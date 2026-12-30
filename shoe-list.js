'use strict';
(() => {
  const filters=document.querySelector('.filters');
  const options=Array.from(filters.querySelectorAll('button'));
  const items=document.querySelectorAll('[data-activity]');
  const status=document.getElementById('filter-status');
  filters.hidden=false;
  for (const button of options) {
    button.addEventListener('click', () => {
      const filter=button.dataset.filter;
      const top=filters.getBoundingClientRect().bottom;
      // Keep the group being read in view when removing rows above it.
      const group=Array.from(document.querySelectorAll('.selection')).find(section =>
        section.getBoundingClientRect().bottom>top+1);
      const atGroup=group && group.getBoundingClientRect().top<=top+1;
      options.forEach(option => option.setAttribute('aria-pressed',String(option===button)));
      items.forEach(row => {row.hidden=filter!=='all' && row.dataset.activity!==filter});
      status.textContent=filter==='all'?'Showing all activities.':'Showing '+ button.textContent.toLowerCase()+' in all three groups.';
      if (atGroup) group.scrollIntoView({block:'start',behavior:'instant'});
    });
  }
})();
