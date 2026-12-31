// app/(auth)/layout.jsx

export const metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default function AuthLayout({ children }) {
  return <main className="">{children}</main>;
}
