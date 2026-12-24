import { useNavigate } from "react-router-dom";
import { Button, ButtonProps } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

/** Opens the app without an account. */
const TryDemoButton = ({ children = "Try the demo", ...props }: ButtonProps) => {
  const navigate = useNavigate();
  const { user, startGuest } = useAuth();

  return (
    <Button
      type="button"
      {...props}
      onClick={() => {
        if (!user) startGuest();
        navigate("/home");
      }}
    >
      {children}
    </Button>
  );
};

export default TryDemoButton;
