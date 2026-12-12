import { ThemeConfig } from "antd";

const theme: ThemeConfig = {
  token: {
    colorPrimary: "#0F2C59",
    colorLink: "#0d6efd",
    borderRadius: 3,
    fontFamily: "var(--font-liAdorNoirrit), sans-serif",
  },
  components: {
    Collapse: {
      contentBg: "#fff",
      headerBg: "#fff",
    },
    Checkbox: {
      colorBorder: "#cbd5e1",
    },
    Rate: {
      starSize: 13,
      starColor: "#F59E0B",
    },
  },
};

export { theme };

