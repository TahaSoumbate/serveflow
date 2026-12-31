export const metadata = {
  robots: { index: false, follow: false },
  title: "ServeFlow · Staff",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className="admin">{children}</div>;
}
