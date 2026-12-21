import { memo } from "react";
import { Button } from "./Button";

interface Props {
  label: string;
  onClick?: () => void;
}

/** White bordered secondary button — meets 44 px minimum touch target. */
export const SecondaryButton = memo(function SecondaryButton({ label, onClick }: Props) {
  return (
    <Button
      variant="outline"
      size="lg"
      fullWidth
      className="min-h-[52px] wp-type-body"
      onClick={onClick}
    >
      {label}
    </Button>
  );
});
