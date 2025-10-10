// src/hooks/useMe.js
import { useEffect, useState } from "react";
import api from "../services/api";

export default function useMe() {
  const [me, setMe] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(()=>{
    (async()=>{
      try {
        const { data } = await api.get("/me");
        setMe(data || null);
        // sync localStorage (fallback)
        if (data?.name) localStorage.setItem("name", data.name);
        if (data?.role) localStorage.setItem("role", data.role);
        if (data?.class_level) localStorage.setItem("class_level", data.class_level);
      } catch {
        // fallback จาก localStorage
        setMe({
          name: localStorage.getItem("name") || null,
          role: localStorage.getItem("role") || null,
          class_level: localStorage.getItem("class_level") || null,
        });
      } finally {
        setLoading(false);
      }
    })();
  },[]);

  return { me, loading };
}
