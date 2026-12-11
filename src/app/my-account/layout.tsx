import SideBar from "./_components/side_bar/SideBar";
import MobileTabs from "./_components/MobileTabs";

const Dashboardlayout = ({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) => {
  return (
    <div className="min-h-screen bg-[#F4F6F9]">
      <div className="max-w-7xl mx-auto px-5 py-6 md:py-8">
        {/* <div className="md:hidden mb-4">
          <MobileTabs />
        </div> */}
        <div className="grid gap-4 md:gap-6 lg:gap-8 md:grid-cols-[260px,minmax(0,1fr)]">
          <div className="md:pt-2 hidden md:block">
            <SideBar />
          </div>
          <div className="w-full">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboardlayout;

