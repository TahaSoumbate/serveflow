import "@fontsource-variable/dm-sans";
import "@fontsource-variable/fraunces";
import "./styles.css";
export const metadata = {
  title: "ServeFlow",
  description: "Restaurant ordering and reservations",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Live />
        {children}
      </body>
    </html>
  );
}
import Live from "./live";
