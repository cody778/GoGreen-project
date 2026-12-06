import { Link } from "react-router";

type BackButtonProps = {
  to: string;
};

export function BackButton({ to }: BackButtonProps) {
  return (
    <Link to={to} className="icon-button back-button" aria-label="Back">
      <img src="/signup/arrow-left.svg" alt="" width="20" height="20" />
    </Link>
  );
}
