import { useFormStatus } from "react-dom";

export function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="glass-btn-primary w-full py-3 px-4"
    >
      {pending ? "Memproses..." : label}
    </button>
  );
}
