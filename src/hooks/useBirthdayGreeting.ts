import { useEffect } from "react";
import { useToast } from "@/hooks/use-toast";

/** Felicita el día del cumpleaños (una vez al año, la primera vez que se abre la web ese día). */
export function useBirthdayGreeting(birthday: string, name: string) {
  const { toast } = useToast();

  useEffect(() => {
    const m = birthday.match(/^\d{4}-(\d{2})-(\d{2})/);
    if (!m) return;
    const today = new Date();
    if (today.getMonth() + 1 !== Number(m[1]) || today.getDate() !== Number(m[2])) return;
    const key = `book-tracker-birthday-greeted-${today.getFullYear()}`;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, "1");
    } catch {
      /* sin almacenamiento: se felicita igualmente */
    }
    toast({
      title: `¡Feliz cumpleaños${name ? `, ${name}` : ""}! 🎂`,
      description: "Que hoy encuentres un buen rato para leer algo que te encante.",
    });
  }, [birthday, name, toast]);
}
