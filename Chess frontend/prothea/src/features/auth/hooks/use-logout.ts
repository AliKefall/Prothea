import { useMutation } from "@tanstack/react-query";
import { useAuthStore } from "../auth-store";
import { logout } from "../api/auth.service";
import { websocketManager } from "@/lib/websocket";
import { clearChat } from "@/features/chat/store/actions";

export function useLogout() {
  const clearSession = useAuthStore((state) => state.clearSession);

  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      websocketManager.disconnect();
      clearChat();
      clearSession();
    },
    onError: () => {
      websocketManager.disconnect();
      clearChat();
      clearSession();
    },
  });
}
