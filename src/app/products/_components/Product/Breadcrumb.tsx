'use client';
import { Breadcrumb } from "antd";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";

const BreadCrumb = ({ title }: { title: string }) => {
  const { dict } = useLanguage();
  const d = dict.breadcrumb;

  return (
    <div>
      <Breadcrumb
        items={[
          {
            title: <Link href="/">{d?.home || "Home"}</Link>,
          },
          {
            title: <Link href="/products">{d?.products || "Products"}</Link>,
          },
          {
            title: <p className=" line-clamp-1">{title}</p>,
          },
        ]}
      />
    </div>
  );
};

export default BreadCrumb;

