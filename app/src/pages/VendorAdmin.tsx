
import VendorDashboard from "@/components/vendor/VendorDashboard";

const VendorAdmin = () => {
  const handleLogout = () => {
    localStorage.clear();
    window.location.href = "/";
  };

  return <VendorDashboard onLogout={handleLogout} />;
};

export default VendorAdmin;
