import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import type { Proposal } from "@/hooks/useProposals";
import { ProposalPreview } from "@/components/proposals/ProposalPreview";
import { SignaturePad } from "@/components/proposals/SignaturePad";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function PublicSignPage() {
  const { token } = useParams();
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [signature, setSignature] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token) return;
    (async () => {
      const { data, error } = await supabase.rpc("get_proposal_by_token", { _token: token });
      if (error) toast.error(error.message);
      const row = Array.isArray(data) ? data[0] : data;
      if (row) setProposal(row as unknown as Proposal);
      setLoading(false);
    })();
  }, [token]);

  const sign = async () => {
    if (!name.trim() || !signature) { toast.error("Please type your name and sign"); return; }
    setSubmitting(true);
    const { data, error } = await supabase.rpc("sign_proposal", {
      _token: token as string, _name: name.trim(), _signature: signature, _ip: "",
    });
    setSubmitting(false);
    if (error) { toast.error(error.message); return; }
    if (data) {
      setProposal(data as unknown as Proposal);
      toast.success("Proposal signed — thank you!");
    }
  };

  if (loading) return <div className="min-h-screen grid place-items-center"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  if (!proposal) return <div className="min-h-screen grid place-items-center text-slate-600">Proposal not found or link expired.</div>;

  const signed = proposal.status === "signed" && proposal.signature_data_url;

  return (
    <div className="min-h-screen bg-slate-100 py-10 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <ProposalPreview proposal={proposal} />

        {signed ? (
          <Card className="p-6 bg-emerald-50 border-emerald-200 flex items-center gap-3">
            <CheckCircle2 className="h-6 w-6 text-emerald-600" />
            <div>
              <div className="font-semibold text-emerald-900">Signed by {proposal.signed_name}</div>
              <div className="text-sm text-emerald-800">{proposal.signed_at && new Date(proposal.signed_at).toLocaleString()}</div>
            </div>
          </Card>
        ) : (
          <Card className="p-6 space-y-4 bg-white">
            <h3 className="text-lg font-semibold">Agree & Sign</h3>
            <div>
              <Label>Your full name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Type your full legal name" />
            </div>
            <div>
              <Label>Signature</Label>
              <SignaturePad onChange={setSignature} />
            </div>
            <Button onClick={sign} disabled={submitting} className="w-full">
              {submitting ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <CheckCircle2 className="h-4 w-4 mr-1" />}
              Agree & Sign
            </Button>
            <p className="text-xs text-slate-500">
              By signing, you agree to the terms outlined in this proposal. A copy will be stored and timestamped.
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}
