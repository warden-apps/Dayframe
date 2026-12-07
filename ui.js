const UI = (() => {
  const paths={
    briefcase:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M3 12c4 3 14 3 18 0m-10 1h2"/>',
    today:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/><rect x="7" y="13" width="4" height="4" rx="1"/>',
    week:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-12 0v11m6-11v11"/>',
    habits:'<path d="M4 7h4l2 3 4-6m-1 4h7M4 16h4l2 3 4-6m-1 4h7"/>',
    progress:'<path d="M4 3v17h17M8 15l4-5 3 2 5-7"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19"/>',
    moon:'<path d="M20.8 14.2A9 9 0 0 1 9.8 3.1 9 9 0 1 0 20.8 14.2Z"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',check:'<path d="m5 12 4.5 4.5L19 7"/>',
    left:'<path d="m14.5 6-6 6 6 6"/>',right:'<path d="m9.5 6 6 6-6 6"/>',
    down:'<path d="m6 9 6 6 6-6"/>',arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
    pin:'<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
    mountain:'<path d="m2 19 7-12 5 8 3-6 5 10H2Z"/><path d="m7 11 2 2 2-2"/>',
    drop:'<path d="M12 2C10 6 5 11 5 15a7 7 0 0 0 14 0c0-4-5-9-7-13Z"/><path d="M8 15a4 4 0 0 0 3 4"/>',
    book:'<path d="M12 6C10 4 6 4 3 5v14c3-1 7-1 9 1 2-2 6-2 9-1V5c-3-1-7-1-9 1Zm0 0v14"/>',
    shoe:'<path d="m4 8 5 3 2-5 3 6 6 3c1 .5 1.5 2 1 4H3v-4l1-7Z"/><path d="M3 16h7m3-4 2-2m0 4 2-2"/>',
    leaf:'<path d="M4 18C2 8 10 5 20 4c0 11-4 16-13 15m-4 2 12-12"/>',
    scale:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 9a7 7 0 0 1 10 0l-5 5-5-5Zm5 4 2-5"/>',
    target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    coffee:'<path d="M4 8h13v6a6 6 0 0 1-6 6H9a5 5 0 0 1-5-5Zm13 1h2a3 3 0 0 1 0 6h-2M7 3v2m4-2v2"/>',
    layers:'<path d="m3 8 9-5 9 5-9 5-9-5Zm0 5 9 5 9-5M3 18l9 5 9-5"/>',
    settings:'<path d="M3 6h7m4 0h7M3 12h12m4 0h2M3 18h3m4 0h11"/><circle cx="12" cy="6" r="2"/><circle cx="17" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
    menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',x:'<path d="m6 6 12 12m0-12L6 18"/>',
    repeat:'<path d="m16 2 4 4-4 4M4 11V9a3 3 0 0 1 3-3h13M8 22l-4-4 4-4m12-1v2a3 3 0 0 1-3 3H4"/>',
    edit:'<path d="m4 15 11-11 5 5L9 20l-6 1 1-6ZM13 6l5 5"/>',
    save:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
    restore:'<path d="M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5"/>',
    grid:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 10h18m-11-7v18"/>',
    circle:'<circle cx="12" cy="12" r="8"/>',device:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M9 21h6m-3-4v4"/>',
    flag:'<path d="M5 21V4c5-5 9 4 15-1v11c-6 5-10-4-15 1"/>'
  };
  const icon=(name,size=18)=>'<svg class="icon" aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+(paths[name]||paths.circle)+'</svg>';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const styles=['mountain','drop','book','shoe','leaf','scale','target','coffee'];
  const badge=(s,size=21)=>'<span class="habit-icon tint-'+s+'">'+icon(styles[s],size)+'</span>';
  const fmt=(day,opts)=>DF.date(day).toLocaleDateString('en-US',opts);
  const short=d=>fmt(d,{month:'short',day:'numeric'});
  const time=t=>{const [h,m]=t.split(':').map(Number);return (h%12||12)+':'+DF.pad(m)+' '+(h<12?'AM':'PM');};
  const range=(a,b)=>{let start=time(a),end=time(b);if(start.slice(-2)===end.slice(-2))start=start.slice(0,-3);return start+' – '+end;};
  function landscape(){
    let lines='';
    for(let i=0;i<87;i++){
      let points='';
      for(let x=-5;x<=605;x+=4){
        const y=146+33*Math.cos(x/100+i*.014)+20*Math.sin(x/48+i*.013)-57*Math.exp(-((x-425-i*.42)**2)/9900)+i*1.59;
        points+=x+','+y.toFixed(2)+' ';
      }
      lines+='<polyline points="'+points+'" fill="none" stroke="#c5c6b9" opacity="'+(0.44+i*.003)+'" stroke-width=".77"/>';
    }
    return '<svg class="landscape" aria-hidden="true" viewBox="0 0 600 240" preserveAspectRatio="xMaxYMid slice"><defs><pattern id="sun-lines" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 1h3" stroke="#d4d3c7" stroke-width="1.4"/></pattern><pattern id="sky-dots" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".65" fill="#aaa99c" opacity=".33"/></pattern></defs><rect width="600" height="240" fill="url(#sky-dots)"/><circle cx="463" cy="75" r="28" fill="url(#sun-lines)"/>'+lines+'</svg>';
  }
  return {icon,esc,badge,styles,fmt,short,time,range,landscape};
})();

