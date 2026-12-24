import "@fontsource-variable/lora";
import "@fontsource-variable/dm-sans";
import "./style.css";
import { Provider } from "../core";
export const metadata = {
  title: "Practica | Interview studio",
  description: "Practise interviews, vivas and project defences.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Provider>{children}</Provider>
      </body>
    </html>
  );
}
