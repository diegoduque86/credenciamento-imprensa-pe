import { MenuSecom } from "@/components/menu-secom";

export default function LayoutSecom({ children }: LayoutProps<"/secom">) {
  return (
    <div className="largura secom">
      <MenuSecom />
      <div>{children}</div>
    </div>
  );
}
