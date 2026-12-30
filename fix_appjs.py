with open(r'D:\SMART-LIBRARY\public\app.js', 'r', encoding='utf-8') as f:
    lines = f.readlines()

new_line = '''async function loadFines(){
  const rows=await api('/api/fines');
  $('#content').innerHTML=pageHead('Financial records','Fines and Payments')+`<div class="panel"><div class="panel-head"><h2>Fine ledger</h2></div><div class="table-responsive"><table class="data-table"><thead><tr><th>User</th><th>Type</th><th>Amount</th><th>Reason</th><th>Status</th></tr></thead><tbody>${rows.map(f=>`<tr><td>${escapeHtml(f.user_name)}</td><td>${escapeHtml(f.type)}</td><td>${Number(f.amount).toFixed(2)}</td><td>${escapeHtml(f.reason||'-')}</td><td>${statusLabel(f.status)}${['admin','librarian'].includes(state.user.role)&&f.status!=='paid'&&f.status!=='waived'?` <button class="btn-link btn-sm p-0 ms-1 fine-pay" data-fine="${f.id}" data-user="${f.user_id}" data-amount="${f.amount}">Record payment</button> <button class="btn-link btn-sm p-0 fine-waive btn-danger-action" data-fine="${f.id}">Waive</button>`:''}</td></tr>`).join('')||'<tr><td colspan="5" class="text-secondary">No fines.</td></tr>'}</tbody></table></div></div>`;
  $$('.fine-pay').forEach(button=>button.addEventListener('click',()=>{
    showModal('Verify fine payment','<form id="paymentForm" class="form-grid"><div><label class="form-label">Amount</label><input name="amount" type="number" step="0.01" class="form-control" value="'+button.dataset.amount+'"></div><div><label class="form-label">Payment method</label><div class="selection-search-shell"><input id="paymentMethodSearch" class="selection-search" autocomplete="off" placeholder="Search payment method"><select name="payment_method_id" id="paymentMethod" class="form-select"><option value="1">Cash</option><option value="2">Bank Transfer</option><option value="3">Card</option><option value="4">Mobile Money</option></select></div></div><div class="col-span-2"><label class="form-label">Reference</label><input name="reference" class="form-control"></div></form><div class="text-end mt-3"><button class="btn btn-success-action" id="savePayment">Verify payment</button></div>',true);
    enableSearchableSelect('paymentMethodSearch','paymentMethod');
    $('#savePayment').addEventListener('click',async()=>{
      try{
        const form=$('#paymentForm'),data=Object.fromEntries(new FormData(form));
        const pmSelect=$('#paymentMethod'),pmSearch=$('#paymentMethodSearch');
        const pmMatch=optionDataFromSelect(pmSelect,pmSearch?.value.trim()||'');
        if(pmMatch)pmSelect.value=pmMatch.value;
        data.payment_method_id=Number(pmSelect?.value||0);
        await api('/api/fines/payments',{method:'POST',body:JSON.stringify(data)});
        closeModal();
        toast('Payment recorded');
        loadFines();
      }catch(e){toast(e.message,'error')}
    });
  }));
  $$('.fine-waive').forEach(button=>button.addEventListener('click',()=>{
    showModal('Waive fine','<form id="waiveForm" class="form-grid"><div><label class="form-label">Reason</label><textarea name="reason" class="form-control" required></div></form><div class="text-end mt-3"><button class="btn btn-danger-action" id="confirmWaive">Waive fine</button></div>',true);
    $('#confirmWaive').addEventListener('click',async()=>{
      try{
        await api(`/api/fines/${button.dataset.fine}/waive`,{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData($('#waiveForm'))))});
        closeModal();
        toast('Fine waived');
        loadFines();
      }catch(e){toast(e.message,'error')}
    });
  }));
}
'''

lines[173] = new_line + '\n'
with open(r'D:\SMART-LIBRARY\public\app.js', 'w', encoding='utf-8') as f:
    f.writelines(lines)
print('Done')
