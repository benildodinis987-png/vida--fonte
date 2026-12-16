/* VidaFonte - Supabase client and data access layer.
   Configure supabase-config.js before using this file. */
(function () {
  window.vfReady = (async function () {
    const cfg = window.VIDAFONTE_CONFIG || {};
    if (!cfg.url || !cfg.anonKey || cfg.anonKey.includes('COLOQUE_')) {
      throw new Error('Supabase não configurado. Verifique supabase-config.js.');
    }

    // Se o CDN principal falhar, tenta carregar a biblioteca por um segundo CDN.
    async function ensureSupabaseLibrary() {
      if (window.supabase && typeof window.supabase.createClient === 'function') return;
      const sources = [
        'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',
        'https://unpkg.com/@supabase/supabase-js@2'
      ];
      let lastError;
      for (const src of sources) {
        try {
          await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = src;
            script.async = true;
            script.onload = resolve;
            script.onerror = () => reject(new Error('Falha ao carregar ' + src));
            document.head.appendChild(script);
          });
          if (window.supabase && typeof window.supabase.createClient === 'function') return;
          throw new Error('A biblioteca foi carregada, mas createClient não está disponível.');
        } catch (error) {
          lastError = error;
        }
      }
      throw new Error('Não foi possível carregar a biblioteca de autenticação Supabase. Verifique a ligação à internet e tente novamente. ' + (lastError?.message || ''));
    }

    await ensureSupabaseLibrary();
    const client = window.supabase.createClient(cfg.url, cfg.anonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    const cacheKey = (kind, userId) => "vf_offline_" + kind + "_" + userId;
    const readCache = (kind, userId, fallback = []) => {
      try { return JSON.parse(localStorage.getItem(cacheKey(kind, userId)) || "null") ?? fallback; }
      catch (_) { return fallback; }
    };
    const writeCache = (kind, userId, value) => {
      try { localStorage.setItem(cacheKey(kind, userId), JSON.stringify(value)); }
      catch (e) { console.warn("VidaFonte: não foi possível actualizar a cópia offline.", e); }
    };
    const pendingKey = userId => cacheKey("pending_measurements", userId);
    async function syncPendingMeasurements() {
      if (!navigator.onLine) return;
      const { data } = await client.auth.getSession();
      const user = data?.session?.user;
      if (!user) return;
      const pending = readCache("pending_measurements", user.id, []);
      if (!pending.length) return;
      const remaining = [];
      for (const item of pending) {
        try {
          const { error } = await client.from("growth_measurements").insert({
            child_id:item.child_id, measured_at:item.measured_at, weight_kg:item.weight_kg,
            height_cm:item.height_cm, arm_circumference_cm:item.arm_circumference_cm,
            head_circumference_cm:item.head_circumference_cm, recorded_by:user.id,
            notes:item.notes, measurement_method:item.measurement_method || "manual"
          });
          if (error) remaining.push(item);
        } catch (_) { remaining.push(item); }
      }
      writeCache("pending_measurements", user.id, remaining);
    }
    window.addEventListener("online", () => { syncPendingMeasurements().catch(console.warn); });
    window.vf = {
    client,
    async requireUser() {
      const { data, error } = await client.auth.getSession();
      const sessionUser = data?.session?.user;
      if (sessionUser && !navigator.onLine) return sessionUser;
      if (sessionUser && !error) return sessionUser;
      if (!navigator.onLine && sessionUser) return sessionUser;
      const back = location.pathname + location.search + location.hash;
      location.href = 'login.html?return=' + encodeURIComponent(back);
      throw new Error(navigator.onLine ? 'Sessão não iniciada.' : 'Não existe uma sessão guardada neste dispositivo. Inicie sessão quando houver internet.');
    },
    async currentChild() {
      await this.requireUser();
      const children = await this.listChildren();
      const selected = localStorage.getItem('vf_selected_child');
      const child = children.find(c => c.id === selected) || children[0] || null;
      if (child) localStorage.setItem('vf_selected_child', child.id);
      else localStorage.removeItem('vf_selected_child');
      return child;
    },
    async addChild(child) {
      await this.requireUser();
      const { data, error } = await client.rpc('register_child_for_current_user', {
        p_full_name: child.full_name,
        p_date_of_birth: child.date_of_birth,
        p_sex: child.sex,
        p_neighborhood: child.neighborhood || null
      });
      if (error) throw error;
      const childId = data;
      if (child.province || child.district || child.administrative_post || child.locality) {
        const { error: geoError } = await client.rpc('save_child_geography', {
          p_child_id: childId,
          p_province: child.province || null,
          p_district: child.district || null,
          p_administrative_post: child.administrative_post || null,
          p_locality: child.locality || null,
          p_neighborhood: child.neighborhood || null,
          p_latitude: child.latitude ?? null,
          p_longitude: child.longitude ?? null
        });
        if (geoError) throw geoError;
      }
      localStorage.setItem('vf_selected_child', childId);
      return { id: childId, ...child };
    },
    async listChildren() {
      const user = await this.requireUser();
      if (!navigator.onLine) {
        const cached = readCache("children", user.id, null);
        if (cached) return cached;
        throw new Error("Ainda não existe uma cópia offline das crianças. Ligue a internet uma vez para preparar os dados neste dispositivo.");
      }
      const { data, error } = await client.from('child_guardians')
        .select('child:children(*)').eq('user_id', user.id);
      if (error) {
        const cached = readCache("children", user.id, null);
        if (cached) return cached;
        throw error;
      }
      const children = (data || []).map(x => x.child).filter(Boolean);
      writeCache("children", user.id, children);
      return children;
    },
    async updateChild(childId, patch) {
      await this.requireUser();
      const allowed = {};
      ["full_name", "date_of_birth", "sex", "neighborhood", "province", "district", "administrative_post", "locality", "latitude", "longitude"].forEach(k => {
        if (patch[k] !== undefined) allowed[k] = patch[k];
      });
      const { data, error } = await client.from("children")
        .update(allowed).eq("id", childId).select("*").single();
      if (error) throw error;
      return data;
    },
    async getProfile() {
      const user = await this.requireUser();
      if (!navigator.onLine) {
        const cached = readCache("profile", user.id, null);
        if (cached) return { ...cached, email: user.email };
        throw new Error("O perfil ainda não foi guardado neste dispositivo. Ligue a internet para preparar o modo offline.");
      }
      const { data, error } = await client.from('profiles').select('*').eq('id', user.id).single();
      if (error) {
        const cached = readCache("profile", user.id, null);
        if (cached) return { ...cached, email: user.email };
        throw error;
      }
      writeCache("profile", user.id, data);
      return { ...data, email: user.email };
    },
    async updateProfile(patch) {
      const user = await this.requireUser();
      const allowed = {}; ['full_name','phone','preferred_language','accessibility_preferences','notification_preferences'].forEach(k => { if (patch[k] !== undefined) allowed[k] = patch[k]; });
      const { data, error } = await client.from('profiles').update(allowed).eq('id', user.id).select().single();
      if (error) throw error; return data;
    },
    async adminOverview() {
      const profile = await this.getProfile();
      if (profile.role !== 'admin') throw new Error('Acesso reservado ao administrador.');
      const [profiles, children, measurements, reports] = await Promise.all([
        client.from('profiles').select('id,full_name,phone,role,created_at').order('created_at',{ascending:false}).limit(100),
        client.from('children').select('id,full_name,date_of_birth,sex,created_at').order('created_at',{ascending:false}).limit(100),
        client.from('growth_measurements').select('id,child_id,measured_at,height_cm,weight_kg').order('created_at',{ascending:false}).limit(100),
        client.from('reports').select('id,report_type,status,created_at,locality').order('created_at',{ascending:false}).limit(100)
      ]);
      for (const r of [profiles,children,measurements,reports]) if (r.error) throw r.error;
      return {profile,profiles:profiles.data||[],children:children.data||[],measurements:measurements.data||[],reports:reports.data||[]};
    },
    async listMeasurements(childId) {
      const user = await this.requireUser();
      const pending = readCache("pending_measurements", user.id, []).filter(x => x.child_id === childId);
      if (!navigator.onLine) {
        const cached = readCache("measurements_" + childId, user.id, null);
        if (!cached) throw new Error("As medições ainda não foram guardadas neste dispositivo. Ligue a internet para preparar o modo offline.");
        return [...cached, ...pending.map((m,i)=>({id:"offline-"+i,data:m.measured_at,peso:Number(m.weight_kg),altura:Number(m.height_cm),braco:m.arm_circumference_cm,cranio:m.head_circumference_cm,notes:m.notes,method:m.measurement_method||"manual"}))].sort((a,b)=>a.data.localeCompare(b.data));
      }
      const { data, error } = await client.from('growth_measurements')
        .select('*').eq('child_id', childId).order('measured_at', { ascending: true });
      if (error) {
        const cached = readCache("measurements_" + childId, user.id, null);
        if (cached) return [...cached, ...pending.map((m,i)=>({id:"offline-"+i,data:m.measured_at,peso:Number(m.weight_kg),altura:Number(m.height_cm),braco:m.arm_circumference_cm,cranio:m.head_circumference_cm,notes:m.notes,method:m.measurement_method||"manual"}))];
        throw error;
      }
      const mapped = (data || []).map(m => ({
        id: m.id, data: m.measured_at, peso: Number(m.weight_kg),
        altura: Number(m.height_cm), braco: m.arm_circumference_cm == null ? null : Number(m.arm_circumference_cm),
        cranio: m.head_circumference_cm == null ? null : Number(m.head_circumference_cm),
        notes: m.notes, method: m.measurement_method || 'manual', cameraEstimate: m.camera_estimate_cm == null ? null : Number(m.camera_estimate_cm), referenceCm: m.camera_reference_cm == null ? null : Number(m.camera_reference_cm)
      }));
      writeCache("measurements_" + childId, user.id, mapped);
      return [...mapped, ...pending.map((m,i)=>({id:"offline-"+i,data:m.measured_at,peso:Number(m.weight_kg),altura:Number(m.height_cm),braco:m.arm_circumference_cm,cranio:m.head_circumference_cm,notes:m.notes,method:m.measurement_method||"manual"}))];
    },
    async uploadMeasurementPhoto(childId, blob) {
      const user = await this.requireUser();
      const path = `${user.id}/${childId}/${Date.now()}.jpg`;
      const { error } = await client.storage.from('measurement-photos').upload(path, blob, { contentType: 'image/jpeg', upsert: false });
      if (error) throw error; return path;
    },
    async addMeasurement(childId, m) {
      const user = await this.requireUser();
      const payload = {
        child_id: childId, measured_at: m.data, weight_kg: m.peso || null,
        height_cm: m.altura, arm_circumference_cm: m.braco || null,
        head_circumference_cm: m.cranio || null, notes: m.notes || null,
        measurement_method: m.method || 'manual', camera_estimate_cm: m.cameraEstimate || null,
        camera_reference_cm: m.referenceCm || null
      };
      if (!navigator.onLine) {
        const pending = readCache("pending_measurements", user.id, []);
        pending.push(payload);
        writeCache("pending_measurements", user.id, pending);
        return { id:"offline-pending", ...payload, pending_sync:true };
      }
      const { data, error } = await client.from('growth_measurements').insert({
        ...payload, recorded_by: user.id, camera_photo_path: m.cameraPhotoPath || null
      }).select().single();
      if (error) throw error;
      return data;
    },
    async signOut() { await client.auth.signOut(); localStorage.removeItem('vf_selected_child'); location.href = 'index.html'; }
    };
    return client;
  })();
})();
