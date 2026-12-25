import pandas as pd
import numpy as np
from catboost import CatBoostClassifier
from sklearn.model_selection import train_test_split
from sklearn.isotonic import IsotonicRegression
from sklearn.metrics import roc_auc_score
import shap

# 1. Загрузка
df = pd.read_csv("features.csv")

# 2. Таргет — правило (быстро + много смен → отмена)
df["cancelled"] = ((df["time_to_purchase"] < 10) & (df["param_changes"] >= 3)).astype(int)

# 3. Признаки (все 7, включая константы — на пилоте они будут вариативны)
features = ["time_to_purchase", "param_changes", "conditions_awareness",
            "time_on_conditions", "basket_complexity", "time_of_day",
            "post_purchase_rationalization"]
X = df[features]
y = df["cancelled"]

# 4. Train/test
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)

# 5. CatBoost
model = CatBoostClassifier(
    iterations=500,
    depth=4,
    learning_rate=0.05,
    l2_leaf_reg=1.0,
    scale_pos_weight=(y_train == 0).sum() / max((y_train == 1).sum(), 1),
    verbose=100,
    random_seed=42,
)
model.fit(X_train, y_train)

# 6. AUC
y_pred = model.predict_proba(X_test)[:, 1]
print("AUC:", roc_auc_score(y_test, y_pred))

# 7. Isotonic
iso = IsotonicRegression(out_of_bounds="clip")
iso.fit(y_pred, y_test)
y_cal = iso.predict(y_pred)
print("Calibrated AUC:", roc_auc_score(y_test, y_cal))

# 8. SHAP
explainer = shap.TreeExplainer(model)
shap_values = explainer.shap_values(X_test)
print("SHAP top-3 (пример):", features[np.argmax(np.abs(shap_values[0]))])

model.save_model("model.cbm")
print("Модель сохранена: model.cbm")