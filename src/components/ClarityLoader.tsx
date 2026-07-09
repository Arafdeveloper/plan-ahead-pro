import { useEffect } from "react";
import { useClarityProjectId } from "@/hooks/useClarityProjectId";

/**
 * Injects the Microsoft Clarity tracking script using the current
 * workspace's configured Project ID. Safe to mount once inside the
 * authenticated app shell.
 */
export function ClarityLoader() {
  const { projectId } = useClarityProjectId();

  useEffect(() => {
    if (!projectId) return;
    const id = projectId.trim();
    if (!id) return;

    // Avoid double-injecting for the same id
    const existing = document.getElementById("ms-clarity-script") as HTMLScriptElement | null;
    if (existing?.dataset.projectId === id) return;
    if (existing) existing.remove();

    const s = document.createElement("script");
    s.id = "ms-clarity-script";
    s.dataset.projectId = id;
    s.type = "text/javascript";
    s.async = true;
    s.innerHTML = `(function(c,l,a,r,i,t,y){
      c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
      t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
      y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
    })(window, document, "clarity", "script", "${id}");`;
    document.head.appendChild(s);
  }, [projectId]);

  return null;
}
