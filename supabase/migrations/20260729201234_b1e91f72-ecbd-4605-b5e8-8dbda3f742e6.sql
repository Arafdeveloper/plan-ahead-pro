CREATE POLICY "ws members read client files" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'client-files' AND public.is_workspace_member(((storage.foldername(name))[1])::uuid));

CREATE POLICY "ws members upload client files" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'client-files' AND public.is_workspace_member(((storage.foldername(name))[1])::uuid));

CREATE POLICY "ws members update client files" ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'client-files' AND public.is_workspace_member(((storage.foldername(name))[1])::uuid));

CREATE POLICY "ws members delete client files" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'client-files' AND public.is_workspace_member(((storage.foldername(name))[1])::uuid));