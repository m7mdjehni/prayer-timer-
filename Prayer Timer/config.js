import { PrayerTimes, CalculationMethod, Madhab } from "adhan";
const today = Math.floor(Date.now()/1000);
const url = `https://api.aladhan.com/v1/timings/${today}?latitude=${coords.latitude}&longitude=${coords.longitude}&method=4`;

const res = await fetch(url);
const data = await res.json();
console.log(data.data.timings);

 // Simple, local prayer times reminder (example). Replace the times with accurate calculation for your location.
    // Keep the image file named exactly: الكعبة_وبرج_الساعة.jpg and place it in the same folder as this HTML.

    const defaultTimes = {
      Fajr: '05:10',
      Dhuhr: '12:30',
      Asr: '15:45',
      Maghrib: '18:20',
      Isha: '19:45'
    };

    // Load user custom times from localStorage
    function loadTimes(){
      const stored = localStorage.getItem('prayertimes_v1');
      return stored ? JSON.parse(stored) : defaultTimes;
    }

    function saveTimes(times){
      localStorage.setItem('prayertimes_v1', JSON.stringify(times));
    }

    let prayerTimes = loadTimes();

    const audio = document.getElementById('adhanAudio');
    let soundOn = true;

    // If you want to use a bundled adhan sound, provide a URL here. For privacy none is included.
    audio.src = '';

    // Populate the list
    function renderTimes(){
      const list = document.getElementById('times');
      list.innerHTML = '';
      for(const [name,time] of Object.entries(prayerTimes)){
        const row = document.createElement('div');
        row.className = 'pray-item';
        row.innerHTML = `<div>${name}</div><div>${time}</div>`;
        list.appendChild(row);
      }
      const now = new Date();
      document.getElementById('dateLine').textContent = now.toLocaleString();
    }

    // Compute next prayer and countdown
    function getNextPrayer(){
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const items = [];
      for(const [name, time] of Object.entries(prayerTimes)){
        const [h,m] = time.split(':').map(Number);
        const dt = new Date(today.getTime()); dt.setHours(h, m, 0, 0);
        items.push({name, dt});
      }
      items.sort((a,b)=>a.dt - b.dt);
      for(const it of items){
        if(it.dt > now) return it;
      }
      // if none left today, return first prayer of next day (Fajr)
      const first = items[0];
      first.dt = new Date(items[0].dt.getTime() + 24*60*60*1000);
      return first;
    }

    function formatTimeDiff(ms){
      if(ms<0) ms = 0;
      const s = Math.floor(ms/1000);
      const hh = String(Math.floor(s/3600)).padStart(2,'0');
      const mm = String(Math.floor((s%3600)/60)).padStart(2,'0');
      const sec = String(s%60).padStart(2,'0');
      return `${hh}:${mm}:${sec}`;
    }

    function tick(){
      const next = getNextPrayer();
      const now = new Date();
      const diff = next.dt - now;
      document.getElementById('nextPrayer').textContent = next.name + ' (' + next.dt.toLocaleTimeString() + ')';
      document.getElementById('count').textContent = formatTimeDiff(diff);

      // If within 30 seconds of time, trigger reminder once
      if(diff <= 30000 && diff >= 0){
        triggerReminder(next.name);
      }
    }

    let lastReminder = null;
    function triggerReminder(prayerName){
      // Avoid repeating the same reminder many times
      const key = prayerName + '_' + new Date().toDateString();
      if(lastReminder === key) return;
      lastReminder = key;

      if(soundOn && audio.src){
        audio.play().catch(()=>{});
      }

      // Browser Notification
      if(window.Notification && Notification.permission === 'granted'){
        new Notification('Prayer time', {body: `It's almost time for ${prayerName}`});
      }
      // small visual flash
      document.body.style.transition = 'background-color 0.3s';
      document.body.style.backgroundColor = 'rgba(255,200,0,0.06)';
      setTimeout(()=>{document.body.style.backgroundColor = ''},700);
    }

    // Controls
    document.getElementById('manualRefresh').addEventListener('click', ()=>{renderTimes();});
    document.getElementById('soundToggle').addEventListener('click', ()=>{soundOn = !soundOn; document.getElementById('soundToggle').textContent = soundOn? 'Sound: ON' : 'Sound: OFF';});

    document.getElementById('notifyToggle').addEventListener('click', async ()=>{
      if(!('Notification' in window)){
        alert('Notifications not supported in this browser.');
        return;
      }
      if(Notification.permission === 'granted'){
        alert('Notifications already granted');
        return;
      }
      const perm = await Notification.requestPermission();
      if(perm === 'granted') alert('Notifications enabled');
    });

    document.getElementById('setCustom').addEventListener('click', ()=>{
      const newTimes = {};
      for(const key of Object.keys(prayerTimes)){
        const val = prompt(`Set time for ${key} (HH:MM)`, prayerTimes[key]);
        if(val && /^\d{1,2}:\d{2}$/.test(val)) newTimes[key] = val;
        else newTimes[key] = prayerTimes[key];
      }
      prayerTimes = newTimes; saveTimes(prayerTimes); renderTimes();
    });

    // initialize
    renderTimes();
    tick();
    setInterval(()=>{tick();}, 1000);

    // Accessibility: allow pressing R to refresh
    document.addEventListener('keydown', e=>{ if(e.key.toLowerCase() === 'r') renderTimes(); });
