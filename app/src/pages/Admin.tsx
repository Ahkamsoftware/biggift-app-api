
import AdminDashboard from "@/components/admin/AdminDashboard";

const Admin = () => {
  const handleLogout = () => {
    localStorage.clear();
    window.location.href = "/";
  };

  return <AdminDashboard onLogout={handleLogout} />;
};

export default Admin;
