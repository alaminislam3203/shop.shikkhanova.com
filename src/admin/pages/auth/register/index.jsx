import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { useForm } from "react-hook-form";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import toast from "react-hot-toast";

import SubmitButton from "@/admin/components/buttons/SubmitButton";
import TextField from "@/admin/components/input/TextField";
import Checkbox from "@/admin/components/input/Checkbox";

import { useUserRegisterMutation } from "@/admin/features/auth/authApiSlice";
import AuthPage from "..";
import { letter, password, soundwave, user } from "@/admin/assets/icons/svgIcons";

const RegisterPage = () => {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();

  const campaign = searchParams.get("campaign");
  const referId = searchParams.get("referId");

  const { handleSubmit, register } = useForm();
  const [acceptedPolicy, setAcceptedPolicy] = useState(false);
  const navigate = useNavigate();

  const [userRegister, { isLoading }] = useUserRegisterMutation();
  const onSubmit = async (data) => {
    const bodyData = data;
    if (campaign) {
      bodyData.campaign = campaign;
    }
    if (referId) {
      bodyData.referId = referId;
      bodyData.page = "sign-up";
    }
    const res = await userRegister(bodyData);
    if (res && res.data?.success) {
      toast.success(
        res.data?.data?.message || t("authPages.registerSuccess", "You are Successfully Registered.")
      );
      navigate("/create-account/verify-email");
    } else {
      toast.error(
        res?.error?.data?.message || t("authPages.networkError", "Sorry! A Network Error Occured!")
      );
    }
  };
  return (
    <AuthPage title={t("authPages.letsGetStarted", "Let's Get Started")}>
      <>
        <p className="text-sm text-center text-black/40 dark:text-white/50">
          {t("authPages.createAccountSubtitle", "Create a Account")}
        </p>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-5 mt-8"
        >
          <TextField
            placeholder={t("authPages.fullNamePlaceholder", "Your Full Name")}
            register={register}
            name="fullName"
            icon={user}
          />
          <TextField
            placeholder={t("authPages.usernamePlaceholder", "username")}
            register={register}
            name="userName"
            icon={soundwave}
          />
          <TextField
            placeholder={t("authPages.emailPlaceholder", "Your Email Address")}
            type="email"
            register={register}
            name="email"
            icon={letter}
          />
          <TextField
            placeholder={t("authPages.strongPasswordPlaceholder", "Type a strong password")}
            type="password"
            register={register}
            name="password"
            icon={password}
          />
          <TextField
            placeholder={t("authPages.confirmPasswordPlaceholder", "Confirm your password")}
            type="password"
            register={register}
            name="confirmPassword"
            icon={password}
          />

          <div className="fl text-sm">
            <Checkbox
              name="policy"
              value={acceptedPolicy}
              setValue={setAcceptedPolicy}
            ></Checkbox>
            <div className="mt-0.5 dark:text-white/75">
              {t("authPages.pleaseAccept", "Please Accept the")}{" "}
              <Link to="/privacy-policy" className="text-primary underline">
                {t("nav.privacyPolicy", "Privacy Policy")}
              </Link>{" "}
              {t("authPages.and", "and")}{" "}
              <Link
                to="/terms-of-conditions"
                className="text-primary underline"
              >
                {t("nav.termsConditions", "Terms of Conditions")}
              </Link>
            </div>
          </div>

          <SubmitButton
            isLoading={isLoading}
            disabled={!acceptedPolicy || isLoading}
            className={!acceptedPolicy ? "opacity-40" : ""}
          >
            {isLoading
              ? t("authPages.creatingAccount", "Creating your Account...")
              : t("authPages.createAccount", "Create Account")}
          </SubmitButton>
        </form>
        <p className="mt-6 text-sm text-center text-black/40 dark:text-white/50">
          {t("authPages.alreadyHaveAccount", "Already have an account?")}{" "}
          <Link to="/sign-in" className="text-primary">
            {t("authPages.signIn", "Sign In")}
          </Link>
        </p>
      </>
    </AuthPage>
  );
};

export default RegisterPage;