import sqlite3, json, csv

def build_features():
    conn = sqlite3.connect("logs.db")
    rows = conn.execute("SELECT session_id, action, payload FROM logs").fetchall()
    conn.close()

    sessions = {}
    for session_id, action, payload_str in rows:
        try:
            payload = json.loads(payload_str)
        except Exception:
            payload = {}
        if session_id not in sessions:
            sessions[session_id] = {
                "time_to_purchase": 0, "param_changes": 0,
                "conditions_awareness": 0, "time_on_conditions": 0,
                "basket_complexity": 0, "time_of_day": 0,
                "payout_preference": "unknown", "post_purchase_rationalization": 0,
            }
        s = sessions[session_id]
        for key in ["time_to_purchase", "param_changes", "conditions_awareness",
                    "time_on_conditions", "basket_complexity", "time_of_day"]:
            if key in payload and payload[key]:
                s[key] = payload[key]
        if action == "payout_choice" and "preference" in payload:
            s["payout_preference"] = payload["preference"]
        if action == "post_purchase":
            s["post_purchase_rationalization"] += 1

    with open("features.csv", "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["session_id", "time_to_purchase", "param_changes",
                         "conditions_awareness", "time_on_conditions",
                         "basket_complexity", "time_of_day",
                         "payout_preference", "post_purchase_rationalization"])
        for sid, s in sessions.items():
            writer.writerow([sid, s["time_to_purchase"], s["param_changes"],
                             s["conditions_awareness"], s["time_on_conditions"],
                             s["basket_complexity"], s["time_of_day"],
                             s["payout_preference"], s["post_purchase_rationalization"]])

    print(f"Готово: {len(sessions)} сессий → features.csv")

if __name__ == "__main__":
    build_features()