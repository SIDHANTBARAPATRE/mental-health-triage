import { Navigate } from "react-router-dom";

export default function ProtectedChat({ children }) {

  const emaDone = localStorage.getItem("emaCompleted");

  if(!emaDone){
    return <Navigate to="/ema" />;
  }

  return children;
}