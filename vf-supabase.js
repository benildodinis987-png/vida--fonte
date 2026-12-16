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
    window.vf = {
    client,
    async requireUser() {
      const { data: { user }, error } = await client.auth.getUser();
      if (error || !user) { const back = location.pathname + location.search + location.hash; location.href = 'login.html?return=' + encodeURIComponent(back); throw new Error('Sessão não iniciada.'); }
      return user;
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
      const { data, error } = await client.from('child_guardians')
        .select('child:children(*)').eq('user_id', user.id);
      if (error) throw error;
      return (data || []).map(x => x.child).filter(Boolean);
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
      const { data, error } = await client.from('profiles').select('*').eq('id', user.id).single();
      if (error) throw error; return { ...data, email: user.email };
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
      const { data, error } = await client.from('growth_measurements')
        .select('*').eq('child_id', childId).order('measured_at', { ascending: true });
      if (error) throw error;
      return (data || []).map(m => ({
        id: m.id, data: m.measured_at, peso: Number(m.weight_kg),
        altura: Number(m.height_cm), braco: m.arm_circumference_cm == null ? null : Number(m.arm_circumference_cm),
        cranio: m.head_circumference_cm == null ? null : Number(m.head_circumference_cm),
        notes: m.notes, method: m.measurement_method || 'manual', cameraEstimate: m.camera_estimate_cm == null ? null : Number(m.camera_estimate_cm), referenceCm: m.camera_reference_cm == null ? null : Number(m.camera_reference_cm)
      }));
    },
    async uploadMeasurementPhoto(childId, blob) {
      const user = await this.requireUser();
      const path = `${user.id}/${childId}/${Date.now()}.jpg`;
      const { error } = await client.storage.from('measurement-photos').upload(path, blob, { contentType: 'image/jpeg', upsert: false });
      if (error) throw error; return path;
    },
    async addMeasurement(childId, m) {
      const user = await this.requireUser();
      const { data, error } = await client.from('growth_measurements').insert({
        child_id: childId, measured_at: m.data, weight_kg: m.peso || null,
        height_cm: m.altura, arm_circumference_cm: m.braco || null,
        head_circumference_cm: m.cranio || null, recorded_by: user.id,
        notes: m.notes || null, measurement_method: m.method || 'manual', camera_estimate_cm: m.cameraEstimate || null, camera_reference_cm: m.referenceCm || null, camera_photo_path: m.cameraPhotoPath || null
      }).select().single();
      if (error) throw error;
      return data;
    },
    async signOut() { await client.auth.signOut(); localStorage.removeItem('vf_selected_child'); location.href = 'index.html'; }
    };
    return client;
  })();
})();
