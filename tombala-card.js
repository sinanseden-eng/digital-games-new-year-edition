// Shared teacher/tablet Tombala ticket. Only the teacher awards stamps.
(function () {
  const ROWS = 3, COLS = 5, SIZE = ROWS * COLS;
  const validCells = cells => Array.isArray(cells) && cells.length === SIZE &&
    cells.every(c => c && typeof c.term === 'string' && typeof c.stamped === 'boolean');
  const rowCounts = cells => Array.from({length: ROWS}, (_, row) =>
    cells.slice(row*COLS, (row+1)*COLS).filter(c => c.stamped).length);
  const completedRows = cells => rowCounts(cells).filter(n => n===COLS).length;
  function element(tag, className, text) {
    const el = document.createElement(tag);
    if(className)el.className=className;
    if(text!==undefined)el.textContent=text;
    return el;
  }
  function setPlayable(ticket, enabled) {
    ticket.querySelectorAll('.tombala-tile').forEach(tile => {
      tile.disabled=!enabled || tile.dataset.stamped==='true';
    });
    ticket.classList.toggle('ticket-answering',enabled);
  }
  function render(ticket, {cells,name,slot=0,onPick,enabled=false}) {
    if(!validCells(cells)){ticket.replaceChildren();return false;}
    ticket.classList.add('tombala-ticket');
    ticket.dataset.team=String(slot);
    ticket.setAttribute('aria-label',(name||'Team')+' Tombala card');
    const counts=rowCounts(cells), rows=completedRows(cells), marked=counts.reduce((a,b)=>a+b,0);
    const header=element('div','ticket-header');
    header.append(element('span','ticket-name',name||'Your card'),element('span','ticket-total',marked+'/'+SIZE+' marked'));
    const milestones=element('div','ticket-milestones');
    ['1. Çinko','2. Çinko','Tombala'].forEach((label,i)=>{
      const milestone=element('div','ticket-milestone'+(rows>=i+1?' achieved':''));
      milestone.append(element('strong','', (rows>=i+1?'✓ ':'')+label),element('small','',i===2?'3 rows':i+1+(i===0?' row':' rows')));
      milestones.append(milestone);
    });
    const body=element('div','ticket-rows');
    counts.forEach((count,row)=>{
      const stripe=element('div','ticket-row'+(count===COLS?' complete':''));
      const label=element('div','ticket-row-label');
      label.append(element('span','', 'Row '+(row+1)),element('strong','',count===COLS?'✓ Complete':count+'/'+COLS));
      const tiles=element('div','ticket-tiles');
      for(let column=0;column<COLS;column++){
        const i=row*COLS+column, cell=cells[i];
        const longWord=cell.term.split(/[\s-]+/).some(word=>word.length>=10);
        const btn=element('button','bingo-cell tombala-tile'+(longWord?' long-word':'')+(cell.stamped?' stamped':''),cell.term);
        btn.type='button';
        btn.dataset.stamped=String(cell.stamped);
        btn.dataset.index=String(i);
        btn.setAttribute('aria-label',cell.term+(cell.stamped?' — marked':''));
        btn.setAttribute('aria-pressed',String(cell.stamped));
        btn.addEventListener('click',()=>{if(!btn.disabled)onPick?.(i)});
        tiles.append(btn);
      }
      stripe.append(label,tiles);body.append(stripe);
    });
    ticket.replaceChildren(header,milestones,body);
    setPlayable(ticket,enabled);
    return true;
  }
  window.TombalaCard={ROWS,COLS,SIZE,validCells,rowCounts,completedRows,render,setPlayable};
})();
