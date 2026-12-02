"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, MessageSquareText } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldLabel, FieldTitle } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { saveAnalysisFeedback } from "@/features/offers/actions";
import { cn } from "@/lib/utils";

type AnalysisFeedbackProps = {
  offerId: string;
  /** Compétences jugées manquantes par la dernière analyse. */
  missingSkills: readonly string[];
  /** Compétences déjà présentes dans le profil (minuscules). */
  knownSkills: readonly string[];
  initialNotes: string;
  /** Méthode de la dernière analyse : seule l'automatique est relancée d'office. */
  latestMethod: "RULES" | "AI" | null;
};

/** « Ton avis sur l'analyse » : compétences déjà maîtrisées et remarques. */
export function AnalysisFeedback({
  offerId,
  missingSkills,
  knownSkills,
  initialNotes,
  latestMethod,
}: AnalysisFeedbackProps) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [notes, setNotes] = useState(initialNotes);
  const [addToProfile, setAddToProfile] = useState(true);
  const [pending, startTransition] = useTransition();
  const [needsRerun, setNeedsRerun] = useState(false);

  const known = new Set(knownSkills);
  const changed = selected.size > 0 || notes.trim() !== initialNotes.trim();

  function toggle(skill: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(skill)) next.delete(skill);
      else next.add(skill);
      return next;
    });
  }

  function save() {
    startTransition(async () => {
      const result = await saveAnalysisFeedback(offerId, {
        skills: [...selected],
        notes,
        addNotesToProfile: addToProfile,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message);
      setSelected(new Set());
      setNeedsRerun(result.data.rescored === null && latestMethod !== null);
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageSquareText className="size-4 text-muted-foreground" aria-hidden />
          Ton avis sur l&apos;analyse
        </CardTitle>
        <CardDescription>
          L&apos;analyse s&apos;est trompée ou ton CV ne dit pas tout ? Coche ce que tu maîtrises déjà
          et précise ton expérience : ce sera pris en compte pour la note et les CV adaptés.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5">
        {missingSkills.length > 0 ? (
          <div className="grid gap-2">
            <p className="text-sm font-medium">Compétences jugées manquantes que tu as déjà utilisées</p>
            <div className="flex flex-wrap gap-1.5">
              {missingSkills.map((skill) => {
                const inProfile = known.has(skill.toLowerCase());
                const isSelected = selected.has(skill);
                return (
                  <button
                    key={skill}
                    type="button"
                    disabled={inProfile || pending}
                    aria-pressed={isSelected}
                    onClick={() => toggle(skill)}
                    title={inProfile ? "Déjà dans ton profil : précise ton expérience dans les remarques" : undefined}
                    className={cn(
                      "inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                      inProfile
                        ? "border-dashed text-muted-foreground"
                        : isSelected
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : "border-red-500/30 bg-background text-red-700 hover:bg-muted dark:text-red-300",
                    )}
                  >
                    {isSelected || inProfile ? <Check className="size-3" aria-hidden /> : null}
                    {skill}
                    {inProfile ? <span className="font-normal">(dans ton profil)</span> : null}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">
              Les compétences cochées sont ajoutées à « Mes compétences ».
            </p>
          </div>
        ) : null}

        <Field>
          <FieldLabel htmlFor={`notes-${offerId}`}>Tes remarques</FieldLabel>
          <Textarea
            id={`notes-${offerId}`}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={4}
            maxLength={3000}
            disabled={pending}
            placeholder={
              "Ex. J'ai utilisé Kubernetes et Helm en 2023 pour migrer une application chez X.\nJenkins au quotidien sur mon poste précédent."
            }
          />
          <FieldDescription>
            Transmises à l&apos;IA pour les prochaines analyses et CV adaptés de cette offre.
          </FieldDescription>
        </Field>

        <Field orientation="horizontal">
          <Checkbox
            id={`notes-profile-${offerId}`}
            checked={addToProfile}
            onCheckedChange={(checked) => setAddToProfile(checked === true)}
            disabled={pending}
          />
          <FieldLabel htmlFor={`notes-profile-${offerId}`} className="font-normal">
            <FieldTitle className="font-normal">
              Ajouter aussi ces remarques à mon profil (« Précisions complémentaires », utilisées pour
              toutes les offres)
            </FieldTitle>
          </FieldLabel>
        </Field>

        {needsRerun ? (
          <p className="rounded-lg bg-muted/60 p-3 text-sm text-muted-foreground">
            C&apos;est enregistré. La dernière analyse ayant été faite avec l&apos;IA, relance-la
            ci-dessous (« Nouvelle analyse ») pour obtenir une note à jour.
          </p>
        ) : null}
      </CardContent>
      <CardFooter className="justify-end">
        <Button onClick={save} disabled={pending || !changed}>
          {pending ? <Loader2 className="animate-spin" data-icon="inline-start" /> : <Check data-icon="inline-start" />}
          {selected.size > 0 ? `Enregistrer et ajouter ${selected.size} compétence(s)` : "Enregistrer"}
        </Button>
      </CardFooter>
    </Card>
  );
}
