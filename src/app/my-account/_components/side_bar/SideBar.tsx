"use client";
import { MdLogout } from "react-icons/md";
import Menu from "./Menu";
import UserInfo from "./UserInfo";
import { useAuth } from "../../../../context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { useRouter } from "next/navigation";
import { Button, Modal } from "antd";
import { useState } from "react";

const SideBar = () => {
  const { logout } = useAuth();
  const { lang } = useLanguage();
  const isBn = lang === "bn";
  const router = useRouter();
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  const handleLogoutClick = () => {
    setLogoutModalOpen(true);
  };

  const handleConfirmLogout = () => {
    logout();
    setLogoutModalOpen(false);
    router.push("/");
  };

  return (
    <>
    <div className="md:sticky md:top-24">
      <div className="md:min-h-[80vh] rounded-2xl bg-white border border-gray-200 shadow-sm p-3 md:p-4 flex flex-col gap-4 justify-between">
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <UserInfo />
          </div>
          <div className="w-full h-px bg-gray-200" />
          <Menu />
        </div>
        <div>
          <div className="w-full h-px bg-gray-200 mb-3" />
          <button
            onClick={handleLogoutClick}
            className="flex items-center gap-2 rounded-full bg-primary text-white px-4 py-2 w-full justify-center text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            <MdLogout />
            {isBn ? "লগ আউট" : "Log Out"}
          </button>
        </div>
      </div>
    </div>

    <Modal
      title={isBn ? "লগ আউট" : "Log Out"}
      open={logoutModalOpen}
      onCancel={() => setLogoutModalOpen(false)}
      footer={
        <div className="flex justify-end gap-2">
          <Button onClick={() => setLogoutModalOpen(false)}>
            {isBn ? "বাতিল" : "Cancel"}
          </Button>
          <Button type="primary" danger onClick={handleConfirmLogout}>
            {isBn ? "হ্যাঁ, লগ আউট" : "Yes, Log Out"}
          </Button>
        </div>
      }
    >
      <p>{isBn ? "আপনি কি নিশ্চিত যে আপনি লগ আউট করতে চান?" : "Are you sure you want to log out?"}</p>
    </Modal>
    </>
  );
};

export default SideBar;

