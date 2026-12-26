"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function EditLink({ id }: { id: number }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setShow(!!data.session));
  }, []);

  if (!show) return null;
  return <a href={`/admin/books?edit=${id}`} className="my-1 text-sm underline">✏️ সম্পাদনা</a>;
}