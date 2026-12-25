(function() {
  const API = '/log';
  const session_id = crypto.randomUUID ? crypto.randomUUID() : 'sess-' + Date.now() + '-' + Math.random();

  let state = {
    cartOpenTs: Date.now(),
    paramChanges: 0,
    conditionsViewed: false,
    conditionsTime: 0,
    conditionsOpenTs: null,
    basketComplexity: 3,
    timeOfDay: new Date().getHours(),
    payoutPreference: null,
    keyTimings: [],
    pasteEvents: 0,
    scrollDepth: 0,
    rageClicks: 0,
    lastClickTs: 0,
  };

  function log(action, payload = {}) {
    fetch(API, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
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
          paste_events: state.pasteEvents,
        }
      })
    }).catch(() => {});
  }

  log('cart_open', { basket_complexity: state.basketComplexity });

  document.getElementById('btn-change-dates').addEventListener('click', () => {
    state.paramChanges++;
    log('param_change', { field: 'dates' });
  });

  const condBlock = document.getElementById('conditions-block');
  document.getElementById('btn-conditions').addEventListener('click', () => {
    const isOpen = condBlock.style.display === 'block';
    condBlock.style.display = isOpen ? 'none' : 'block';
    if (!isOpen) {
      state.conditionsViewed = true;
      state.conditionsOpenTs = Date.now();
      log('conditions_view', { action: 'open' });
    } else {
      if (state.conditionsOpenTs) {
        state.conditionsTime += Date.now() - state.conditionsOpenTs;
        state.conditionsOpenTs = null;
      }
      log('conditions_view', { action: 'close', time_on_conditions: Math.round(state.conditionsTime / 1000) });
    }
  });

  window.addEventListener('scroll', () => {
    const depth = Math.round((window.scrollY + window.innerHeight) / document.body.scrollHeight * 100);
    if (depth > state.scrollDepth) {
      state.scrollDepth = depth;
      log('scroll', { depth });
    }
  });

  document.addEventListener('click', () => {
    const now = Date.now();
    if (now - state.lastClickTs < 300) state.rageClicks++;
    state.lastClickTs = now;
  });

  document.addEventListener('keydown', (e) => {
    if (e.key.length === 1) {
      state.keyTimings.push(Date.now());
      if (state.keyTimings.length > 20) state.keyTimings.shift();
    }
  });
  document.addEventListener('paste', () => {
    state.pasteEvents++;
    log('paste', {});
  });

  document.getElementById('btn-pay').addEventListener('click', () => {
    if (state.conditionsOpenTs) {
      state.conditionsTime += Date.now() - state.conditionsOpenTs;
    }
    log('pay_click', {
      time_to_purchase: Math.round((Date.now() - state.cartOpenTs) / 1000),
      param_changes: state.paramChanges,
      conditions_awareness: state.conditionsViewed ? 1 : 0,
      time_on_conditions: Math.round(state.conditionsTime / 1000),
    });

    const choice = confirm('Выберите выплату: OK = деньги, Cancel = бонусы');
    state.payoutPreference = choice ? 'money' : 'bonus';
    log('payout_choice', { preference: state.payoutPreference });

    setTimeout(() => {
      log('post_purchase', { event: 'return_to_cart_after_pay' });
    }, 3000);
  });

  window.addEventListener('beforeunload', () => {
    if (state.conditionsOpenTs) {
      state.conditionsTime += Date.now() - state.conditionsOpenTs;
    }
    log('session_end', {});
  });
})();