const repairAccountingSummary=()=>{
 const stats=document.querySelector('main .accounting-summary-stats');
 if(!stats)return;
 const snapshot=window.getAccountingSnapshot();
 const {settledTotal,settledCount,average,netTotal,supplementTotal,cancelledCount,honoredCount}=snapshot;
 stats.innerHTML=`<div class="stat"><div class="label">HONORAIRES PERÇUS (BRUTS)</div><div class="accounting-line"><strong>${euro(settledTotal)}</strong></div></div><div class="stat"><div class="label">CONSULTATIONS HONORÉES</div><div class="accounting-line"><strong>${honoredCount}</strong></div></div><div class="stat peach"><div class="label">MOYENNE PAR SÉANCE</div><div class="accounting-line"><strong>${euro(average)} / séance</strong></div></div><div class="stat"><div class="label">NET PERÇU (APRÈS ABATTEMENT)</div><div class="accounting-line"><strong>${euroExact(netTotal)}</strong></div></div><div class="stat peach"><div class="label">HONORAIRES<br>EN SUS</div><div class="accounting-line"><strong>${euro(supplementTotal)}</strong></div></div><div class="stat"><div class="label">CONSULTATIONS ANNULÉES</div><div class="accounting-line"><strong>${cancelledCount}</strong></div></div>`;
};

const renderWithAccountingRepair=render;
render=()=>{
 renderWithAccountingRepair();
 repairAccountingSummary();
 const stats=document.querySelector('main .accounting-summary-stats');
 const receivedNote=document.querySelector('main .stats .stat:first-child .label:last-child');
 if(receivedNote)receivedNote.textContent=`${window.getAccountingSnapshot().settledCount} consultations réglées`;
 if(stats){
  document.querySelector('main .accounting-percentage-chart')?.remove();
  const snapshot=window.getAccountingSnapshot();
  const paidDenominator=snapshot.settledTotal+snapshot.supplementTotal;
  const paidRatio=paidDenominator?snapshot.settledTotal/paidDenominator*100:0;
  const honoredDenominator=snapshot.honoredCount+snapshot.cancelledCount;
  const honoredRatio=honoredDenominator?snapshot.honoredCount/honoredDenominator*100:0;
  const chart=document.createElement('section');
  chart.className='card accounting-percentage-chart';
  chart.innerHTML=`<h2>Synthèse en pourcentage</h2><div class="percentage-row"><div class="percentage-label"><span>Honoraires perçus</span><strong>${paidRatio.toFixed(1)} %</strong></div><div class="percentage-track"><div class="percentage-fill paid" style="width:${paidRatio.toFixed(1)}%"></div></div><div class="percentage-scale"><span>0 %</span><span>100 %</span></div></div><div class="percentage-row"><div class="percentage-label"><span>Consultations honorées</span><strong>${honoredRatio.toFixed(1)} %</strong></div><div class="percentage-track"><div class="percentage-fill honored" style="width:${honoredRatio.toFixed(1)}%"></div></div><div class="percentage-scale"><span>0 %</span><span>100 %</span></div></div>`;
  stats.after(chart);
 }

 const settledCard=document.querySelector('main .accounting-grid .card:nth-child(2)');
 if(!settledCard)return;
 const settledRows=rowsForAccountingPeriod().filter(row=>row.paid);
 settledCard.querySelector('.settled-summary')?.remove();
 settledCard.querySelectorAll('tbody tr').forEach((row,index)=>{
  const typeCell=row.children[2];
  if(typeCell&&settledRows[index])typeCell.textContent=settledRows[index].place==='remote'?'Distanciel':'Cabinet';
 });
 const remoteCount=settledRows.filter(row=>row.place==='remote').length;
 const summary=document.createElement('p');
 summary.className='settled-summary';
 summary.innerHTML=`<strong>${settledRows.length} consultations</strong><br>dont ${remoteCount} distanciel<br><strong>${(settledRows.length*20/60).toLocaleString('fr-FR',{maximumFractionDigits:1})} heures</strong>`;
 settledCard.querySelector('h2')?.after(summary);
};
