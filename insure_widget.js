(function() {
  const API = '/log';
  const session_id = 'sess-' + Date.now() + '-' + Math.random().toString(36).slice(2);

  let state = {
    cartOpenTs: Date.now(),
    paramChanges: 0,
    conditionsViewed: false,
    conditionsTime: 0,
    conditionsOpenTs: null,
    basketComplexity: 3,
    timeOfDay: new Date().getHours(),
    payoutPreference: null,
    scrollDepth: 0,
    rageClicks: 0,
    lastClickTs: 0,
  };

  const statusEl = document.getElementById('status');
  function setStatus(msg) {
    if (statusEl) statusEl.textContent = msg;
  }

  function log(action, payload = {}) {
    const body = {
      session_id,
      step: 'cart',
      action,
      payload: {
        ...payload,
        ts: Date.now(),
        time_to_purchase: Math.round((Date.now() - state.cartOpenTs) / 1000),
        param_changes: state.paramChanges,
        conditions_awareness: state.conditionsViewed ? 1 : 0,
        time_on_conditions: Math.round(state.conditionsTime / 1000),
        basket_complexity: state.basketComplexity,
        time_of_day: state.timeOfDay,
        payout_preference: state.payoutPreference,
        scroll_depth: state.scrollDepth,
        rage_clicks: state.rageClicks,
      }
    };
    console.log('LOG:', action, body.payload);
    fetch(API, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(body)
    }).catch((err) => console.error('FETCH ERROR:', err));
  }

  log('cart_open', { basket_complexity: state.basketComplexity });

  // 1. Изменить даты
  const btnDates = document.getElementById('btn-change-dates');
  if (btnDates) {
    btnDates.addEventListener('click', () => {
      state.paramChanges++;
      setStatus('Даты изменены: ' + state.paramChanges + ' раз');
      log('param_change', { field: 'dates' });
    });
  } else {
    console.error('btn-change-dates NOT FOUND');
  }

  // 2. Условия
  const condBlock = document.getElementById('conditions-block');
  const btnCond = document.getElementById('btn-conditions');
  if (btnCond && condBlock) {
    btnCond.addEventListener('click', () => {
      const isOpen = condBlock.style.display === 'block';
      condBlock.style.display = isOpen ? 'none' : 'block';
      if (!isOpen) {
        state.conditionsViewed = true;
        state.conditionsOpenTs = Date.now();
        setStatus('Условия открыты');
        log('conditions_view', { action: 'open' });
      } else {
        if (state.conditionsOpenTs) {
          state.conditionsTime += Date.now() - state.conditionsOpenTs;
          state.conditionsOpenTs = null;
        }
        setStatus('Условия закрыты');
        log('conditions_view', { action: 'close', time_on_conditions: Math.round(state.conditionsTime / 1000) });
      }
    });
  } else {
    console.error('btn-conditions OR conditions-block NOT FOUND');
  }

  // 3. Оплата
  const btnPay = document.getElementById('btn-pay');
  if (btnPay) {
    btnPay.addEventListener('click', () => {
      if (state.conditionsOpenTs) {
        state.conditionsTime += Date.now() - state.conditionsOpenTs;
      }
      setStatus('Оплата...');
      log('pay_click', {
        time_to_purchase: Math.round((Date.now() - state.cartOpenTs) / 1000),
        param_changes: state.paramChanges,
        conditions_awareness: state.conditionsViewed ? 1 : 0,
        time_on_conditions: Math.round(state.conditionsTime / 1000),
      });

      const choice = confirm('Выберите выплату: OK = деньги, Cancel = бонусы');
      state.payoutPreference = choice ? 'money' : 'bonus';
      setStatus('Выплата: ' + (choice ? 'деньги' : 'бонусы'));
      log('payout_choice', { preference: state.payoutPreference });

      setTimeout(() => {
        log('post_purchase', { event: 'return_to_cart_after_pay' });
      }, 3000);
    });
  } else {
    console.error('btn-pay NOT FOUND');
  }

  // 4. Скролл
  window.addEventListener('scroll', () => {
    const depth = Math.round((window.scrollY + window.innerHeight) / document.body.scrollHeight * 100);
    if (depth > state.scrollDepth) {
      state.scrollDepth = depth;
      log('scroll', { depth });
    }
  });

  // 5. Клики (rage)
  document.addEventListener('click', () => {
    const now = Date.now();
    if (now - state.lastClickTs < 300) state.rageClicks++;
    state.lastClickTs = now;
  });

  // 6. Уход со страницы
  window.addEventListener('beforeunload', () => {
    if (state.conditionsOpenTs) {
      state.conditionsTime += Date.now() - state.conditionsOpenTs;
    }
    log('session_end', {});
  });
})();