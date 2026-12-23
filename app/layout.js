import "./globals.css";

export const metadata = {
  title: "Món quà Noel dành cho bạn",
  description: "Ông già Noel cưỡi tuần lộc kéo xe chở bao gạo ST25 đi phát quà trong khung cảnh Giáng Sinh 3D.",
  openGraph: {
    title: "Món quà Noel dành cho bạn",
    description: "Một món quà Noel ấm áp từ người đồng nghiệp bí mật.",
    locale: "vi_VN",
    type: "website",
  },
};

export const viewport = {
  themeColor: "#07141b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
