"use client";
import CartProduct from "../../app/checkout/_components/CartProduct";
import { useCart } from "../../context/CartContext";
import { cn } from "../../utils/cn";
import { Badge, Drawer, Empty } from "antd";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React from "react";
import toast from "react-hot-toast";
import { IoCartOutline } from "react-icons/io5";
import { useLanguage } from "@/context/LanguageContext";

const CartDrawer: React.FC = () => {
  const { cart, loading } = useCart();
  const [open, setOpen] = React.useState<boolean>(false);
  const router = useRouter();
  const { dict } = useLanguage();
  const d = dict.cartDrawer;

  const handleClick = () => {
    setOpen(true);
  };

  const items = Array.isArray(cart?.items) ? cart.items : [];
  const badgeCount = typeof cart?.totalItems === "number" ? cart.totalItems : items.length;

  return (
    <>
      <div
        onClick={handleClick}
        className="md:py-0 py-3 md:flex-none flex md:items-start items-center md:justify-normal justify-center group transition-all duration-150 ease-linear cursor-pointer"
      >
        <Badge count={badgeCount} size="small" color="#C8102E">
          <div className="text-[#0F2C59] group-hover:text-[#0d6efd] transition-all duration-150 ease-linear text-[34px] sm:text-[32px] md:text-[26px] lg:text-[28px]">
            <IoCartOutline />
          </div>
        </Badge>
      </div>
      <Drawer
        closable
        destroyOnClose
        title={<p className="font-bold text-[#0F2C59]">{d?.title || "Shopping Cart"}</p>}
        placement="right"
        open={open}
        onClose={() => setOpen(false)}
      >
        <div className=" flex flex-col justify-between gap-5 h-full ">
          <div className=" flex flex-col gap-4">
            {items.length > 0 ? (
              items.map((item) => (
                <CartProduct key={item.id} item={item} />
              ))
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
            )}
          </div>
          <div className=" flex gap-4 items-center justify-between py-4">
            <Link
              href="/view-cart"
              onClick={() => setOpen(false)}
              className=" flex-1 text-[#0F2C59] border-[#0F2C59] border text-center py-2.5 rounded-xl font-semibold hover:text-white hover:bg-[#0F2C59] transition-all duration-200 ease-linear"
            >
              {d?.viewCart || "View cart"}
            </Link>
            <button
              onClick={() => {
                if (items.length > 0) {
                  setOpen(false);
                  router.push("/checkout");
                } else {
                  toast(d?.cartEmpty || "Your cart is empty!");
                }
              }}
              className={cn(
                "flex-1 bg-[#C8102E] text-white border-[#C8102E] border text-center py-2.5 rounded-xl font-semibold cursor-pointer hover:bg-[#A50D26] hover:border-[#A50D26] shadow-sm transition-all duration-200 ease-linear"
              )}
            >
              {d?.checkout || "Checkout"}
            </button>
          </div>
        </div>
      </Drawer>
    </>
  );
};

export default CartDrawer;


