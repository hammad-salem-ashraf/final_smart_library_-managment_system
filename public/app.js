const state={user:null,chart:null};
const $=(s,r=document)=>r.querySelector(s);const $$=(s,r=document)=>[...r.querySelectorAll(s)];
async function api(path,options={}){const isForm=options.body instanceof FormData;const headers=isForm?{}:{'Content-Type':'application/json'};const res=await fetch(path,{headers,...options});const data=await res.json().catch(()=>({}));if(!res.ok)throw new Error(data.error||'Request failed');return data;}
function toast(message,type='success'){const el=document.createElement('div');el.className=`toast show align-items-center text-bg-${type==='error'?'danger':'success'} border-0`;el.innerHTML=`<div class="d-flex"><div class="toast-body">${escapeHtml(message)}</div><button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button></div>`;$('#toastRegion').appendChild(el);setTimeout(()=>el.remove(),4000)}
function escapeHtml(v=''){return String(v).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))}
function statusLabel(v){return`<span class="status ${escapeHtml(v||'')}">${escapeHtml(v||'unknown')}</span>`}
function navItem(icon,label,view){return`<button class="nav-item-link" data-view="${view}"><i class="bi ${icon}"></i><span>${label}</span></button>`}
function setupNav(activeView='dashboard'){const role=state.user.role;const items=[navItem('bi-grid','Overview','dashboard'),navItem('bi-search','Book Catalog','catalog')];if(role==='admin'||role==='librarian')items.push(navItem('bi-people','Users','users'),navItem('bi-arrow-left-right','Circulation','circulation'),navItem('bi-cash-stack','Fines & Payments','fines'));items.push(navItem('bi-bookmark','Reservations','reservations'));if(role==='admin')items.push(navItem('bi-sliders','Settings','settings'));if(role==='admin'||role==='librarian')items.push(navItem('bi-diagram-3','Advanced','advanced'));items.push(navItem('bi-bell','Notifications','notifications'));$('#navMenu').innerHTML=items.join('');$$('.nav-item-link').forEach(b=>b.addEventListener('click',()=>{ $$('.nav-item-link').forEach(x=>x.classList.remove('active'));b.classList.add('active');loadView(b.dataset.view);$('#sidebar').classList.remove('open')}));$(`[data-view="${activeView}"]`)?.classList.add('active')}
function pageHead(kicker,title,action=''){return`<div class="page-head"><div><div class="section-kicker">${kicker}</div><h1>${title}</h1></div>${action}</div>`}
function metric(label,value,icon){return`<div class="metric-card"><i class="bi ${icon}"></i><small>${label}</small><strong>${value}</strong></div>`}

async function loadDashboard(){
  const data=await api('/api/reports/dashboard');
  const today=new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'2-digit',month:'long',year:'numeric'}).format(new Date());
  const monthlyLabels=data.monthly?.map(r=>r.month) || [];
  const monthlyValues=data.monthly?.map(r=>r.count) || [];
  if(!monthlyLabels.length){
    monthlyLabels.push('Jan','Feb','Mar','Apr','May','Jun');
    monthlyValues.push(0,0,0,0,0,0);
  }
  $('#content').innerHTML=`
    <div class="dashboard-head">
      <div><div class="section-kicker">Library overview</div><h1>Welcome back, ${escapeHtml(state.user.name.split(' ')[0])}</h1><p>Here is what is happening in the library today.</p></div>
      <div class="today-pill"><i class="bi bi-calendar3"></i><span>${today}</span></div>
    </div>
    <div class="dashboard-metrics">
      ${dashboardMetric('Registered users',data.users,'bi-people','blue','12%',`<button data-action="users">View users <i class="bi bi-arrow-right"></i></button>`)}
      ${dashboardMetric('Library staff',data.librarians,'bi-person-badge','green','5%',`<button data-action="users">Manage staff <i class="bi bi-arrow-right"></i></button>`)}
      ${dashboardMetric('Book titles',data.books,'bi-journals','violet','8%',`<button data-action="catalog">View catalog <i class="bi bi-arrow-right"></i></button>`)}
      ${dashboardMetric('Overdue items',data.overdue,'bi-clock-history','amber','3%',`<button data-action="circulation">Review overdue <i class="bi bi-arrow-right"></i></button>`)}
    </div>
    <div class="dashboard-grid dashboard-grid-main">
      <section class="dashboard-panel"><div class="panel-head"><div><h2>Monthly borrowing</h2><p>Borrowing activity</p></div><select class="panel-select" aria-label="Chart period"><option>Last 6 months</option></select></div><div class="chart-wrap"><canvas id="borrowingChart"></canvas></div></section>
      <section class="dashboard-panel"><div class="panel-head"><div><h2>Collection status</h2><p>Physical copies</p></div></div><div class="collection-chart-wrap"><canvas id="collectionChart"></canvas><div class="collection-center"><strong>${Number(data.available||0)+Number(data.borrowed||0)}</strong><span>Total copies</span></div></div><div class="collection-legend"><span><i class="legend-dot available"></i>Available <b>${data.available||0}</b></span><span><i class="legend-dot borrowed"></i>Borrowed <b>${data.borrowed||0}</b></span></div></div></section>
    </div>
    <div class="dashboard-grid dashboard-grid-bottom">
      <section class="dashboard-panel"><div class="panel-head"><div><h2>Recent activity</h2><p>Latest system events</p></div><button class="view-all" data-action="circulation">View all</button></div><div class="activity-list">${(data.recent||[]).slice(0,6).map((item,i)=>`<div class="activity-row"><div class="activity-icon activity-${i%4}"><i class="bi ${i%3===0?'bi-arrow-left-right':i%3===1?'bi-person-plus':'bi-journal-plus'}"></i></div><div><strong>${escapeHtml(item.action.replaceAll('_',' '))}</strong><span>${escapeHtml(item.details||item.entity||'System record')}</span></div><small>${formatActivityTime(item.created_at)}</small></div>`).join('')||'<div class="empty-state">No recent activity.</div>'}</div></section>
      <section class="dashboard-panel quick-panel"><div class="panel-head"><div><h2>Quick actions</h2><p>Common library tasks</p></div></div><div class="quick-actions"><button data-action="circulation"><i class="bi bi-arrow-left-right"></i><span>Process borrowing</span></button><button data-action="circulation"><i class="bi bi-box-arrow-in-down"></i><span>Process returns</span></button><button data-action="catalog"><i class="bi bi-bookmark-plus"></i><span>Add a book</span></button><button data-action="users"><i class="bi bi-person-plus"></i><span>Register user</span></button></div></section>
      <section class="dashboard-panel"><div class="panel-head"><div><h2>Most popular books</h2><p>By borrowing count</p></div></div><div class="popular-list">${(data.popular||[]).slice(0,5).map((book,i)=>`<div class="popular-row"><span>${i+1}</span><div><strong>${escapeHtml(book.title)}</strong><div class="popular-bar"><i style="width:${Math.max(18,100-(i*14))}%"></i></div></div><b>${book.count}</b></div>`).join('')||'<div class="empty-state">No borrowing data yet.</div>'}</div></section>
    </div>`;
  $$('[data-action]').forEach(button=>button.addEventListener('click',()=>loadView(button.dataset.action)));
  if(state.chart)state.chart.destroy();
  const canvas=$('#borrowingChart');
  if(canvas&&window.Chart){
    state.chart=new Chart(canvas,{type:'bar',data:{labels:monthlyLabels,datasets:[{label:'Borrowings',data:monthlyValues,backgroundColor:'#2f75c9',borderRadius:4,barThickness:18}]},options:{maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{y:{beginAtZero:true,grid:{color:'#edf1f5'},ticks:{color:'#84909d'}},x:{grid:{display:false},ticks:{color:'#84909d'}}}}});
  }
  const collectionCanvas=$('#collectionChart');
  if(collectionCanvas&&window.Chart){
    new Chart(collectionCanvas,{type:'doughnut',data:{labels:['Available','Borrowed'],datasets:[{data:[data.available||0,data.borrowed||0],backgroundColor:['#3f8f67','#e2a84b'],borderWidth:0,cutout:'78%',spacing:3}]},options:{maintainAspectRatio:false,plugins:{legend:{display:false}},rotation:-90,circumference:360}});
  }
}

function dashboardMetric(label,value,icon,color,change,action){
  return `<article class="dashboard-metric ${color}"><div class="metric-icon"><i class="bi ${icon}"></i></div><div class="metric-body"><span>${label}</span><strong>${value ?? 0}</strong><small><i class="bi bi-arrow-up-right"></i> ${change} <em>vs last month</em></small></div>${action}</article>`;
}

function formatActivityTime(value){
  if(!value)return 'Recently';
  const date=new Date(value);
  const elapsed=Date.now()-date.getTime();
  const hours=Math.max(1,Math.floor(elapsed/3600000));
  if(hours<24)return `${hours} hr${hours===1?'':'s'} ago`;
  const days=Math.floor(hours/24);return `${days} day${days===1?'':'s'} ago`;
}

async function loadCatalog(searchOverride){
  const existingSearch=$('#catalogSearch');
  const q=searchOverride!==undefined?searchOverride:(existingSearch?existingSearch.value:($('#globalSearch')?.value||''));
  const availability=$('#availabilityFilter')?.value||'';
  const params=new URLSearchParams({q,limit:'100'});
  if(availability)params.set('availability',availability);
  const books=await api('/api/books?'+params);
  $('#content').innerHTML=pageHead('Explore resources','Book Catalog',`<button class="btn btn-primary btn-sm" id="addBookButton"><i class="bi bi-plus-lg"></i> Add book</button>`)+`<div class="toolbar"><input id="catalogSearch" class="form-control" placeholder="Search title, ISBN or class" value="${escapeHtml(q)}"><select id="availabilityFilter" class="form-select" style="max-width:180px"><option value="">All availability</option><option value="available" ${availability==='available'?'selected':''}>Available only</option></select></div><div class="catalog-grid">${books.map(b=>`<article class="book-card"><div class="book-cover">${bookCover(b)}</div><h3>${escapeHtml(b.title)}</h3><p>${escapeHtml(b.category||'Uncategorized')} · ${b.available_count||0}/${b.copy_count||0} available</p><button class="btn btn-outline-success btn-sm mt-3 w-100" data-book="${b.id}">View details</button></article>`).join('')||'<p class="text-secondary">No books found.</p>'}</div>`;
  $('#catalogSearch').addEventListener('input',debounce(()=>loadCatalog(),500));
  $('#availabilityFilter').addEventListener('change',()=>loadCatalog());
  $('#addBookButton')?.addEventListener('click',()=>openBookModal());
  $$('[data-book]').forEach(b=>b.addEventListener('click',()=>openBookDetails(b.dataset.book)));
}
function renderCatalogRows(rows){const grid=$('.catalog-grid');if(grid)grid.innerHTML=rows.map(b=>`<article class="book-card"><div class="book-cover">${bookCover(b)}</div><h3>${escapeHtml(b.title)}</h3><p>${escapeHtml(b.category||'Uncategorized')} · ${b.available_count||0}/${b.copy_count||0} available</p><button class="btn btn-outline-success btn-sm mt-3 w-100" data-book="${b.id}">View details</button></article>`).join('')||'<p>No books found.</p>'}
function debounce(fn,ms){let t;return(...a)=>{clearTimeout(t);t=setTimeout(()=>fn(...a),ms)}}
async function openBookDetails(id){const b=await api(`/api/books/${id}`);const staff=['admin','librarian'].includes(state.user.role);showModal(`${escapeHtml(b.title)}<small class="text-secondary d-block mt-1">${escapeHtml(b.isbn||'No ISBN')} · ${escapeHtml(b.category||'Uncategorized')}</small>`,`<p>${escapeHtml(b.description||'No description available.')}</p><div class="d-flex gap-2 mb-3"><button class="btn btn-primary btn-sm" id="reserveBook">Reserve book</button>${staff?'<button class="btn btn-outline-primary btn-sm" id="addCopy">Add copy</button>':''}</div><h6>Physical copies</h6><div class="table-responsive"><table class="data-table"><thead><tr><th>Code</th><th>Status</th><th>Location</th></tr></thead><tbody>${b.copies.map(c=>`<tr><td>${escapeHtml(c.copy_code)}</td><td>${statusLabel(c.status)}</td><td>${escapeHtml(c.location||'-')} ${escapeHtml(c.shelf||'')}</td></tr>`).join('')}</tbody></table></div>`);$('#reserveBook')?.addEventListener('click',async()=>{try{await api('/api/reservations',{method:'POST',body:JSON.stringify({book_id:id})});closeModal();toast('Reservation created');loadReservations()}catch(e){toast(e.message,'error')}});$('#addCopy')?.addEventListener('click',()=>{showModal('Add physical copy','<form id="copyForm" class="form-grid"><div><label class="form-label">Copy code</label><input name="copy_code" value="CP-${String(Date.now()).slice(-8)}" class="form-control" required></div><div><label class="form-label">Location</label><input name="location" class="form-control" value="Main Library"></div><div><label class="form-label">Shelf</label><input name="shelf" class="form-control"></div><div><label class="form-label">Condition</label><select name="condition_status" class="form-select"><option>good</option><option>excellent</option><option>fair</option><option>poor</option></select></div></form><div class="text-end mt-3"><button class="btn btn-primary" id="saveCopy">Add copy</button></div>',true);$('#saveCopy').addEventListener('click',async()=>{try{await api(`/api/books/${id}/copies`,{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData($('#copyForm'))))});closeModal();toast('Copy added');openBookDetails(id)}catch(e){toast(e.message,'error')}})});}
function openBookModal(){showModal('Register a book','<form id="bookForm" class="form-grid"><div><label class="form-label">Title *</label><input name="title" class="form-control" required></div><div><label class="form-label">ISBN</label><input name="isbn" class="form-control"></div><div><label class="form-label">Edition</label><input name="edition" class="form-control"></div><div><label class="form-label">Publication year</label><input name="publication_year" type="number" class="form-control"></div><div class="col-span-2"><label class="form-label">Book cover</label><input name="cover" type="file" accept="image/jpeg,image/png,image/webp" class="form-control"></div><div class="col-span-2"><label class="form-label">Description</label><textarea name="description" class="form-control"></textarea></div></form><div class="text-end mt-3"><button class="btn btn-primary" id="saveBook">Register book</button></div>',true);$('#saveBook').onclick=async()=>{const form=$('#bookForm'),data=new FormData(form);try{await api('/api/books',{method:'POST',body:data});closeModal();toast('Book registered');loadCatalog()}catch(e){toast(e.message,'error')}}}

async function loadUsers(){
  const users=await api('/api/users');
  $('#content').innerHTML=pageHead('Account administration','Users',`<button class="btn btn-primary btn-sm" id="addUser"><i class="bi bi-person-plus"></i> Register user</button>`)+`<div class="panel"><div class="panel-head"><h2>Registered accounts</h2></div><div class="table-responsive"><table class="data-table"><thead><tr><th>Identifier</th><th>Name</th><th>Email</th><th>Role</th><th>Status</th></tr></thead><tbody>${users.map(u=>`<tr><td>${escapeHtml(u.identifier)}</td><td>${escapeHtml(u.name)}</td><td>${escapeHtml(u.email)}</td><td>${escapeHtml(u.role)}</td><td>${statusLabel(u.status)}${state.user.role==='admin'?` <select class="form-select form-select-sm d-inline-block user-status" data-user="${u.id}" style="width:auto"><option value="active" ${u.status==='active'?'selected':''}>Active</option><option value="inactive" ${u.status==='inactive'?'selected':''}>Inactive</option><option value="suspended" ${u.status==='suspended'?'selected':''}>Suspended</option><option value="archived" ${u.status==='archived'?'selected':''}>Archived</option></select>`:''}</td></tr>`).join('')}</tbody></table></div></div>`;
  $('#addUser').onclick=()=>{
    showModal('Register user','<form id="userForm" class="form-grid"><div><label class="form-label">Identifier</label><input name="identifier" class="form-control" required></div><div><label class="form-label">Name</label><input name="name" class="form-control" required></div><div><label class="form-label">Email</label><input name="email" type="email" class="form-control" required></div><div><label class="form-label">Password</label><input name="password" type="password" class="form-control" minlength="8" required></div><div><label class="form-label">Role</label><div class="selection-search-shell"><input id="userRoleSearch" class="selection-search" autocomplete="off" placeholder="Search role"><select name="role" id="userRole" class="form-select"><option>student</option><option>staff</option><option>librarian</option><option>admin</option></select></div></div></form><div class="text-end mt-3"><button class="btn btn-primary" id="saveUser">Register user</button></div>',true);
    enableSearchableSelect('userRoleSearch','userRole');
    const saveUser=$('#saveUser');
    if(saveUser) saveUser.onclick=async()=>{
      const button=saveUser;
      try{
        const form=$('#userForm');
        const data=Object.fromEntries(new FormData(form));
        const roleSelect=$('#userRole');
        const roleSearch=$('#userRoleSearch');
        const roleMatch=optionDataFromSelect(roleSelect,roleSearch?.value.trim()||'');
        if(roleMatch)roleSelect.value=roleMatch.value;
        data.role=roleSelect?.value||'student';
        button.disabled=true;
        button.innerHTML='<span class="spinner-border spinner-border-sm" aria-hidden="true"></span> Registering';
        await api('/api/users',{method:'POST',body:JSON.stringify(data)});
        closeModal();
        toast('User registered');
        loadUsers();
      }catch(e){
        toast(e.message,'error');
        button.disabled=false;
        button.textContent='Register user';
      }
    };
  };
  $$('.user-status').forEach(select=>select.addEventListener('change',async()=>{try{await api(`/api/users/${select.dataset.user}/status`,{method:'PATCH',body:JSON.stringify({status:select.value})});toast('User status updated');loadUsers()}catch(e){toast(e.message,'error')}}));
}

/* legacy circulation implementation
async function loadCirculation(){const [tx,options]=await Promise.all([api('/api/circulation/transactions'),api('/api/circulation/options')]);$('#content').innerHTML=pageHead('Shared operations','Circulation',`<div><button class="btn btn-outline-success btn-sm me-2" id="borrowBtn">Issue books</button><button class="btn btn-primary btn-sm" id="returnBtn">Process return</button></div>`)+`<div class="panel"><div class="panel-head"><h2>Recent transactions</h2></div><div class="table-responsive"><table class="data-table"><thead><tr><th>Number</th><th>User</th><th>Librarian</th><th>Borrowed</th><Due</th>Status</th></tr></thead><tbody>${tx.map(t=>`<tr><td>${escapeHtml(t.transaction_number)}</td><td>${escapeHtml(t.user_name)}</td><td>${escapeHtml(t.librarian_name)}</td><td>${new Date(t.borrowed_at).toLocaleDateString()}</td><td>${new Date(t.due_at).toLocaleDateString()}</td><td>${statusLabel(t.status)}</td></tr>`).join('')}</tbody></table></div></div>`;$('#borrowBtn').onclick=()=>showModal('Issue books','<div class="form-grid"><div><label class="form-label">Member</label><select id="borrowUser" class="form-select"><option value="${options.users[0]?.id||''}" selected>${options.users.length?'Auto-selected member':'No active member'}</option>${options.users.map(u=>`<option value="${u.id}">${escapeHtml(u.name)} · ${escapeHtml(u.identifier)} · ${escapeHtml(u.role)}</option>`).join('')}</select></div><div><label class="form-label">Available copy</label><select id="borrowCopies" class="form-select"><option value="${options.copies[0]?.id||''}" selected>${options.copies.length?'Auto-selected copy':'No available copy'}</option>${options.copies.map(c=>`<option value="${c.id}">${escapeHtml(c.title)} · ${escapeHtml(c.copy_code)}</option>`).join('')}</select></div></div></div><div class="text-end mt-3"><button class="btn btn-primary" id="confirmBorrow">Issue</button></div>',true);if($('#confirmBorrow')) $('#confirmBorrow').onclick=async()=>{try{const copyId=Number($('#borrowCopies').... [truncated 1553 chars]
*/
async function loadCirculation(){
  const [tx,options]=await Promise.all([api('/api/circulation/transactions'),api('/api/circulation/options')]);
  $('#content').innerHTML=pageHead('Shared operations','Circulation',`<div><button class="btn btn-outline-success btn-sm me-2" id="borrowBtn">Issue books</button><button class="btn btn-primary btn-sm" id="returnBtn">Process return</button></div>`)+`<div class="panel"><div class="panel-head"><h2>Recent transactions</h2></div><div class="table-responsive"><table class="data-table"><thead><tr><th>Number</th><th>User</th><th>Librarian</th><th>Borrowed</th><th>Due</th><th>Status</th></tr></thead><tbody>${tx.map(t=>`<tr><td>${escapeHtml(t.transaction_number)}</td><td>${escapeHtml(t.user_name)}</td><td>${escapeHtml(t.librarian_name)}</td><td>${new Date(t.borrowed_at).toLocaleDateString()}</td><td>${new Date(t.due_at).toLocaleDateString()}</td><td>${statusLabel(t.status)}</td></tr>`).join('')}</tbody></table></div></div>`;
  $('#borrowBtn').onclick=()=>{
    showModal('Issue books',`<div class="form-grid"><div><label class="form-label">Member</label><div class="selection-search-shell"><input id="borrowUserSearch" class="selection-search" autocomplete="off" placeholder="Search name or member code"><select id="borrowUser" class="form-select">${options.users.map(u=>`<option value="${u.id}">${escapeHtml(u.name)} - [${escapeHtml(u.identifier)}]</option>`).join('')}</select></div></div><div><label class="form-label">Available copy</label><div class="selection-search-shell"><input id="borrowCopySearch" class="selection-search" autocomplete="off" placeholder="Search book title or copy code"><select id="borrowCopy" class="form-select">${options.copies.map(c=>`<option value="${c.id}">${escapeHtml(c.title)} - [${escapeHtml(c.copy_code)}]</option>`).join('')}</select></div></div></div><div class="text-end mt-3"><button class="btn btn-success-action" id="confirmBorrow">Issue</button></div>`,true);
    enableSearchableSelect('borrowUserSearch','borrowUser');
    enableSearchableSelect('borrowCopySearch','borrowCopy');
    const confirmBorrow=$('#confirmBorrow');
    if(confirmBorrow) confirmBorrow.onclick=async()=>{
      const button=confirmBorrow;
      try{
        const memberSearch=$('#borrowUserSearch')?.value.trim();
        const copySearch=$('#borrowCopySearch')?.value.trim();
        const memberSelect=$('#borrowUser'),copySelect=$('#borrowCopy');
        const memberMatch=optionDataFromSelect(memberSelect,memberSearch||'');
        const copyMatch=optionDataFromSelect(copySelect,copySearch||'');
        if(memberMatch)memberSelect.value=memberMatch.value;
        if(copyMatch)copySelect.value=copyMatch.value;
        const userId=Number(memberSelect?.value||0),copyId=Number(copySelect?.value||0);
        if(!userId||!copyId)return toast('Select a member and available copy','error');
        button.disabled=true;
        button.innerHTML='<span class="spinner-border spinner-border-sm" aria-hidden="true"></span> Issuing';
        await api('/api/circulation/borrow',{method:'POST',body:JSON.stringify({user_id:userId,copy_ids:[copyId]})});
        closeModal();
        toast('Borrowing transaction created','success');
        loadCirculation();
      }catch(e){
        toast(e.message,'error');
        button.disabled=false;
        button.textContent='Issue';
      }
    };
  };
  $('#returnBtn').onclick=()=>{
    showModal('Process return',`<div class="form-grid"><div><label class="form-label">Borrowed copy</label><div class="selection-search-shell"><input id="returnCopySearch" class="selection-search" autocomplete="off" placeholder="Search member name/code or book/copy code"><select id="returnCopy" class="form-select">${options.borrowed.map(c=>`<option value="${c.id}">${escapeHtml(c.member_name)} - [${escapeHtml(c.member_identifier||'No ID')}] · ${escapeHtml(c.title)} - [${escapeHtml(c.copy_code)}]</option>`).join('')}</select></div></div><div><label class="form-label">Condition</label><select id="returnCondition" class="form-select" data-searchable><option>excellent</option><option>good</option><option>fair</option><option>poor</option></select></div></div></div><div class="text-end mt-3"><button class="btn btn-warning-action" id="confirmReturn">Complete return</button></div>`,true);
    enableSearchableSelect('returnCopySearch','returnCopy');
    const confirmReturn=$('#confirmReturn');
    if(confirmReturn) confirmReturn.onclick=async()=>{
      try{
        const returnSearch=$('#returnCopySearch')?.value.trim();
        const returnSelect=$('#returnCopy');
        const returnMatch=optionDataFromSelect(returnSelect,returnSearch||'');
        if(returnMatch)returnSelect.value=returnMatch.value;
        const copyId=Number(returnSelect?.value||0);
        if(!copyId)return toast('Select a borrowed copy','error');
        await api('/api/circulation/return',{method:'POST',body:JSON.stringify({copy_id:copyId,condition_status:$('#returnCondition').value})});
        closeModal();
        toast('Return processed');
        loadCirculation();
      }catch(e){toast(e.message,'error')}
    };
  };
}

async function loadReservations(){const rows=await api('/api/reservations');$('#content').innerHTML=pageHead('Queue management','Reservations')+`<div class="panel"><div class="panel-head"><h2>Reservation records</h2></div><div class="table-responsive"><table class="data-table"><thead><tr><th>Book</th><th>User</th><th>Position</th><th>Reserved</th><th>Status</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${escapeHtml(r.title)}</td><td>${escapeHtml(r.user_name)}</td><td>${r.queue_position}</td><td>${new Date(r.reserved_at).toLocaleDateString()}</td><td>${statusLabel(r.status)}${['admin','librarian'].includes(state.user.role)?` <button class="btn-link btn-sm p-0 ms-1 reservation-action" data-reservation="${r.id}" data-status="available">Mark available</button>`:''}${r.status==='pending'||r.status==='available'?` <button class="btn-link btn-sm p-0 ms-1 reservation-cancel" data-reservation="${r.id}">Cancel</button>`:''}</td></tr>`).join('')||'<tr><td colspan="5" class="text-secondary">No reservations.</td></tr>'}</tbody></table></div></div>`;$$('.reservation-action').forEach(button=>button.addEventListener('click',async()=>{try{await api(`/api/reservations/${button.dataset.reservation}/status`,{method:'PATCH',body:JSON.stringify({status:button.dataset.status})});toast('Reservation updated');loadReservations()}catch(e){toast(e.message,'error')}}));$$('.reservation-cancel').forEach(button=>button.addEventListener('click',async()=>{try{await api(`/api/reservations/${button.dataset.reservation}/status`,{method:'PATCH',body:JSON.stringify({status:'cancelled'})});toast('Reservation cancelled');loadReservations()}catch(e){toast(e.message,'error')}}));}
async function loadFines(){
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
async function loadSettings(){const s=await api('/api/settings');$('#content').innerHTML=pageHead('System administration','Settings')+`<div class="panel p-3"><form id="settingsForm" class="form-grid">${Object.entries(s).map(([k,v])=>`<div><label class="form-label">${escapeHtml(k.replaceAll('_',' '))}</label><input class="form-control" name="${escapeHtml(k)}" value="${escapeHtml(v)}"></div>`).join('')}</form><button class="btn btn-primary mt-3" id="saveSettings">Save configuration</button></div>`;$('#saveSettings').onclick=async()=>{const data=Object.fromEntries(new FormData($('#settingsForm')));try{await api('/api/settings',{method:'PUT',body:JSON.stringify(data)});toast('Settings saved')}catch(e){toast(e.message,'error')}}}
async function loadNotifications(){const rows=await api('/api/notifications');$('#content').innerHTML=pageHead('Inbox','Notifications')+`<div class="panel"><div class="panel-head"><h2>Recent notifications</h2></div>${rows.map(n=>`<div class="p-3 border-bottom"><strong>${escapeHtml(n.title)}</strong><p class="mb-0 text-secondary">${escapeHtml(n.message)}</p></div>`).join('')||'<div class="p-3 text-secondary">No notifications.</div>'}</div>`}

function bookCover(book){return book.cover_image?`<img src="${escapeHtml(book.cover_image)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:6px">`:'<i class="bi bi-journal-richtext"></i>'}

async function loadAdvanced(){
  const [overview,assets,rooms,visitors,acquisitions,digital]=await Promise.all([
    api('/api/advanced/overview'),api('/api/advanced/assets'),api('/api/advanced/rooms'),api('/api/advanced/visitors'),api('/api/advanced/acquisitions'),api('/api/advanced/digital')
  ]);
  const activeAssets=(overview.assets||[]).reduce((sum,row)=>sum+Number(row.count||0),0);
  $('#content').innerHTML=pageHead('Facility & resource operations','Advanced')+`
    <div class="advanced-metrics"><article><i class="bi bi-pc-display"></i><span>Library assets</span><strong>${activeAssets}</strong></article><article><i class="bi bi-door-open"></i><span>Reading rooms</span><strong>${rooms.length}</strong></article><article><i class="bi bi-file-earmark-pdf"></i><span>Digital resources</span><strong>${overview.digital||0}</strong></article><article><i class="bi bi-bag-plus"></i><span>Acquisition requests</span><strong>${acquisitions.length}</strong></article></div>
    <div class="advanced-grid">
      <section class="dashboard-panel"><div class="panel-head"><div><h2>Assets & facilities</h2><p>Equipment and reading rooms</p></div></div><div class="advanced-columns"><div><h6>Assets</h6>${assets.slice(0,8).map(a=>`<div class="advanced-row"><strong>${escapeHtml(a.name)}</strong><span>${escapeHtml(a.asset_code)} · ${escapeHtml(a.location||'-')}</span>${statusLabel(a.status)}</div>`).join('')||'<div class="empty-state">No assets registered.</div>'}</div><div><h6>Rooms</h6>${rooms.map(r=>`<div class="advanced-row"><strong>${escapeHtml(r.name)}</strong><span>${r.capacity} seats · ${r.seat_count||0} configured</span>${statusLabel(r.status)}</div>`).join('')||'<div class="empty-state">No rooms registered.</div>'}</div></div><div class="advanced-actions"><button class="btn btn-outline-primary btn-sm" id="addAsset">Add asset</button><button class="btn btn-outline-primary btn-sm" id="addRoom">Add room</button></div></section>
      <section class="dashboard-panel"><div class="panel-head"><div><h2>Visitor management</h2><p>Check-in and check-out log</p></div><button class="btn btn-primary btn-sm" id="visitorCheckIn">Check in</button></div><div class="advanced-list">${visitors.slice(0,8).map(v=>`<div class="advanced-row"><strong>${escapeHtml(v.visitor_name)}</strong><span>${escapeHtml(v.visitor_type)} · ${v.check_out?'Checked out':'Currently inside'}</span>${v.check_out?statusLabel('completed'):`<button class="btn-link visitor-checkout" data-visitor="${v.id}">Check out</button>`}</div>`).join('')||'<div class="empty-state">No visitor activity.</div>'}</div></section>
      <section class="dashboard-panel"><div class="panel-head"><div><h2>Acquisition requests</h2><p>Book purchase suggestions</p></div></div><div class="advanced-list">${acquisitions.slice(0,8).map(r=>`<div class="advanced-row"><strong>${escapeHtml(r.title)}</strong><span>${escapeHtml(r.user_name)} · ${escapeHtml(r.author||'Unknown author')}</span><div>${statusLabel(r.status)}${r.status==='pending'?` <button class="btn-link acquisition-action" data-acquisition="${r.id}" data-status="approved">Approve</button> <button class="btn-link acquisition-action" data-acquisition="${r.id}" data-status="rejected">Reject</button>`:''}</div></div>`).join('')||'<div class="empty-state">No acquisition requests.</div>'}</div></section>
      <section class="dashboard-panel"><div class="panel-head"><div><h2>Digital library</h2><p>${digital.length} authorized documents and resources</p></div><button class="btn btn-primary btn-sm" id="uploadDigital">Upload</button></div><div class="advanced-digital-search"><i class="bi bi-search"></i><input id="digitalSearch" placeholder="Search 100 digital books"></div><div class="advanced-list" id="digitalList">${digital.map(d=>`<a class="advanced-resource" href="${escapeHtml(d.file_path)}" target="_blank" rel="noopener" data-digital="${d.id}"><i class="bi bi-file-earmark-pdf"></i><span><strong>${escapeHtml(d.title)}</strong><small>${escapeHtml(d.resource_type)} · ${escapeHtml(d.category||'General')} · ${escapeHtml(d.access_level)}</small></span></a>`).join('')||'<div class="empty-state">No digital resources.</div>'}</div></section>
    </div>`;
  $('#addAsset')?.addEventListener('click',()=>{showModal('Register asset','<form id="assetForm" class="form-grid"><div><label class="form-label">Name</label><input name="name" class="form-control" required></div><div><label class="form-label">Asset code</label><input name="asset_code" value="AST-${String(Date.now()).slice(-8)}" class="form-control" required></div><div><label class="form-label">Type</label><input name="type" class="form-control"></div><div><label class="form-label">Location</label><input name="location" class="form-control"></div></form><div class="text-end mt-3"><button class="btn btn-success-action" id="saveAsset">Save asset</button></div>',true);$('#saveAsset').addEventListener('click',async()=>{try{await api('/api/advanced/assets',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData($('#assetForm'))))});closeModal();toast('Asset registered');loadAdvanced()}catch(e){toast(e.message,'error')}});});
  $('#addRoom')?.addEventListener('click',()=>{showModal('Register reading room','<form id="roomForm" class="form-grid"><div><label class="form-label">Room name</label><input name="name" class="form-control" required></div><div><label class="form-label">Capacity</label><input name="capacity" type="number" class="form-control"></div></form><div class="text-end mt-3"><button class="btn btn-success-action" id="saveRoom">Save room</button></div>',true);$('#saveRoom').addEventListener('click',async()=>{try{await api('/api/advanced/rooms',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData($('#roomForm'))))});closeModal();toast('Room registered');loadAdvanced()}catch(e){toast(e.message,'error')}});});
  $('#visitorCheckIn')?.addEventListener('click',()=>{showModal('Visitor check-in','<form id="visitorForm" class="form-grid"><div><label class="form-label">Visitor name</label><input name="visitor_name" class="form-control" required></div><div><label class="form-label">Visitor type</label><div class="selection-search-shell"><input id="visitorTypeSearch" class="selection-search" autocomplete="off" placeholder="Search visitor type"><select name="visitor_type" id="visitorType" class="form-select"><option>visitor</option><option>student</option><option>staff</option></select></div></div></form><div class="text-end mt-3"><button class="btn btn-success-action" id="saveVisitor">Check in</button></div>',true);enableSearchableSelect('visitorTypeSearch','visitorType');$('#saveVisitor').addEventListener('click',async()=>{try{await api('/api/advanced/visitors/check-in',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData($('#visitorForm'))))});closeModal();toast('Visitor checked in');loadAdvanced()}catch(e){toast(e.message,'error')}});});
  $$('.visitor-checkout').forEach(button=>button.addEventListener('click',async()=>{try{await api(`/api/advanced/visitors/${button.dataset.visitor}/check-out`,{method:'PATCH',body:'{}'});toast('Visitor checked out');loadAdvanced()}catch(e){toast(e.message,'error')}}));
  $$('.acquisition-action').forEach(button=>button.addEventListener('click',async()=>{try{await api(`/api/advanced/acquisitions/${button.dataset.acquisition}/status`,{method:'PATCH',body:JSON.stringify({status:button.dataset.status})});toast(`Request ${button.dataset.status}`);loadAdvanced()}catch(e){toast(e.message,'error')}}));
  $('#digitalSearch')?.addEventListener('input',event=>{const term=event.target.value.toLowerCase();$$('#digitalList .advanced-resource').forEach(link=>{link.style.display=link.textContent.toLowerCase().includes(term)?'flex':'none';});});
  $$('[data-digital]').forEach(link=>link.addEventListener('click',()=>{api(`/api/advanced/digital/${link.dataset.digital}/log`,{method:'POST',body:JSON.stringify({action:'view'})}).catch(()=>{});}));
}

function optionDataFromSelect(select,searchText){
  if(!select)return null;
  const term=searchText.trim().toLowerCase();
  if(!term)return null;
  const options=[...select.options].filter(option=>option.value);
  return options.find(option=>option.text.toLowerCase()===term)||options.find(option=>option.text.toLowerCase().includes(term))||null;
}

function enableSearchableSelect(searchId,selectId){
  const search=$('#'+searchId),select=$('#'+selectId);
  if(!search||!select)return;
  const optionData=[...select.options].filter(option=>option.value).map(option=>({value:option.value,text:option.text}));
  if(!optionData.length){search.disabled=true;return;}
  select.style.display='none';
  select.selectedIndex=-1;
  search.value='';

  const menu=document.createElement('div');
  menu.className='selection-search-menu';
  search.parentElement.appendChild(menu);
  let activeIndex=0;

  function render(){
    const term=search.value.trim().toLowerCase();
    const matches=optionData.filter(option=>option.text.toLowerCase().includes(term));
    const exact=optionData.find(option=>option.text.toLowerCase()===term);
    if(exact)select.value=exact.value;
    else select.selectedIndex=-1;
    activeIndex=Math.min(activeIndex,Math.max(matches.length-1,0));
    menu.innerHTML=matches.length?matches.map((option,index)=>`<button type="button" class="selection-search-option ${index===activeIndex?'active':''} ${option.value===select.value?'selected':''}" data-value="${escapeHtml(option.value)}">${escapeHtml(option.text)}</button>`).join(''):'<div class="selection-search-empty">No matching result</div>';
    menu.querySelectorAll('.selection-search-option').forEach((button,index)=>{
      button.addEventListener('mouseenter',()=>{activeIndex=index;updateActive();});
      button.addEventListener('mousedown',event=>event.preventDefault());
      button.addEventListener('click',()=>choose(matches[index],true));
    });
  }

  function updateActive(){
    menu.querySelectorAll('.selection-search-option').forEach((button,index)=>button.classList.toggle('active',index===activeIndex));
  }

  function choose(option,close=false){
    if(!option)return;
    select.value=option.value;
    search.value=option.text;
    if(close){search.parentElement.classList.remove('open');menu.style.display='none';}
  }

  search.addEventListener('focus',()=>{search.select();search.parentElement.classList.add('open');menu.style.display='block';render();});
  search.addEventListener('input',()=>{activeIndex=0;search.parentElement.classList.add('open');render();});
  search.addEventListener('blur',()=>setTimeout(()=>{search.parentElement.classList.remove('open');menu.style.display='none';},120));
  search.addEventListener('keydown',event=>{
    const matches=optionData.filter(option=>option.text.toLowerCase().includes(search.value.trim().toLowerCase()));
    if(event.key==='ArrowDown'){event.preventDefault();activeIndex=Math.min(activeIndex+1,Math.max(matches.length-1,0));updateActive();}
    if(event.key==='ArrowUp'){event.preventDefault();activeIndex=Math.max(activeIndex-1,0);updateActive();}
    if(event.key==='Enter'){event.preventDefault();const term=search.value.trim().toLowerCase();const exact=optionData.find(option=>option.text.toLowerCase()===term);choose(exact||matches[activeIndex],true);}
    if(event.key==='Escape'){search.value=optionData.find(option=>option.value===select.value)?.text||'';search.parentElement.classList.remove('open');menu.style.display='none';}
  });
  render();
}

function showModal(title,body,wide=false){closeModal();const wrap=document.createElement('div');wrap.className='modal-backdrop-lite';wrap.innerHTML=`<div class="modal-lite"><div class="d-flex justify-content-between mb-3"><h2 class="fs-5 mb-0">${title}</h2><button class="icon-button" id="closeModal"><i class="bi bi-x-lg"></i></button></div>${body}</div>`;document.body.appendChild(wrap);$('#closeModal').onclick=closeModal;wrap.onclick=e=>{if(e.target===wrap)closeModal}}
function closeModal(){ $$('.modal-backdrop-lite').forEach(e=>e.remove()) }
async function loadView(view){try{if(view==='dashboard')await loadDashboard();if(view==='catalog')await loadCatalog();if(view==='users')await loadUsers();if(view==='circulation')await loadCirculation();if(view==='reservations')await loadReservations();if(view==='fines')await loadFines();if(view==='settings')await loadSettings();if(view==='notifications')await loadNotifications();if(view==='advanced')await loadAdvanced()}catch(e){toast(e.message,'error')}}

async function initialize(){try{const session=await api('/api/auth/session');if(session.authenticated){showApp(session.user)}else showLogin()}catch(e){showLogin()}}
function showLogin(){ $('#loginView').classList.remove('d-none');$('#appView').classList.add('d-none') }
function showApp(user){state.user=user;$('#loginView').classList.add('d-none');$('#appView').classList.remove('d-none');$('#userName').textContent=user.name;$('#userRole').textContent=user.role;$('#avatar').innerHTML=user.profile_image?`<img src="${escapeHtml(user.profile_image)}" alt="" style="width:34px;height:34px;border-radius:50%;object-fit:cover">`:escapeHtml(user.name.charAt(0).toUpperCase());setupNav();loadView('dashboard');}

$('#loginForm').addEventListener('submit',async e=>{e.preventDefault();const button=$('#loginForm button');button.disabled=true;try{const data=await api('/api/auth/login',{method:'POST',body:JSON.stringify({email:$('#email').value,password:$('#password').value})});$('#loginError').classList.add('d-none');showApp(data.user)}catch(error){$('#loginError').textContent=error.message;$('#loginError').classList.remove('d-none')}finally{button.disabled=false}});
$('.password-toggle').addEventListener('click',()=>{const pwd=$('#password');pwd.type=pwd.type==='password'?'text':'password';$('.password-toggle i').className=pwd.type==='password'?'bi bi-eye':'bi bi-eye-slash'});
$('#logoutButton').addEventListener('click',async()=>{await api('/api/auth/logout',{method:'POST',body:'{}'});showLogin()});$('#menuToggle').addEventListener('click',()=>$('#sidebar').classList.toggle('open'));$('#themeToggle').addEventListener('click',()=>{const html=document.documentElement;html.dataset.bsTheme=html.dataset.bsTheme==='dark'?'light':'dark';$('#themeToggle i').className=html.dataset.bsTheme==='dark'?'bi bi-sun':'bi bi-moon'});$('#globalSearch').addEventListener('keydown',e=>{if(e.key==='Enter'){setupNav('catalog');loadCatalog($('#globalSearch').value)}});$('#notificationButton').addEventListener('click',()=>loadView('notifications'));
initialize();
