// One read-write transaction covers the gate, send lease and outbox head.
// IndexedDB serializes overlapping writers even across Safari tabs. Network
// work always happens outside a transaction. No secrets in localStorage.
export function openQueue(factory) {
  let opening;
  function connect() {
    if (opening) return opening;
    opening = new Promise((resolve,reject) => {
      const req = factory.open('ache.travel.english.sync.v1',1);
      let failed = false;
      req.onupgradeneeded = () => {
        req.result.createObjectStore('device');
        req.result.createObjectStore('pending',{autoIncrement:true});
        req.result.createObjectStore('clips',{autoIncrement:true});
      };
      req.onblocked = req.onerror = () => {
        failed = true;
        opening = null;
        reject(new Error('sync storage unavailable'));
      };
      req.onsuccess = () => {
        const db = req.result;
        if (failed) { db.close(); return; }
        db.onversionchange = db.onclose = () => { db.close(); opening = null; };
        resolve(db);
      };
    });
    return opening;
  }

  return async function transact(edit) {
    const db = await connect();
    return new Promise((resolve,reject) => {
      const tx = db.transaction(['device','pending','clips'],'readwrite');
      const device = tx.objectStore('device'), pending = tx.objectStore('pending');
      const clips = tx.objectStore('clips'), clipCount = clips.count(), clipHead = clips.openCursor();
      const meta = device.get('state'), size = pending.count(), first = pending.openCursor();
      let result;
      tx.onabort = () => reject(new Error('sync transaction aborted'));
      tx.oncomplete = () => resolve(result);
      // Requests execute in order. The cursor is the last read.
      first.onsuccess = () => {
        try {
          const head = first.result;
          const q = {
            count:size.result, first:head?.value,
            clips:clipCount.result, recording:clipHead.result?.value,
            addClip(item) { clips.add(item); this.clips++; },
            dropClip() { clipHead.result.delete(); this.clips--; },
            clearClips() { clips.clear(); this.clips=0; },
            put(info) { device.put(info,'state'); },
            push(record) { pending.add(record); this.count++; },
            shift() { head.delete(); this.count--; },
            reset() { device.clear(); pending.clear(); this.clearClips(); this.count = 0; }
          };
          result = edit(meta.result || {},q);
        } catch {
          tx.abort();
        }
      };
    });
  };
}
