import { Navigate, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectIsLoggedIn, selectUser } from '../store/authSlice';

const UserRoute = () => {
  const isLoggedIn = useSelector(selectIsLoggedIn);
  const user = useSelector(selectUser);

  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }

  // Redirect dietitians to their dashboard
  if (user?.role === 'dietitian') {
    return <Navigate to="/dietitian/dashboard" replace />;
  }

  // Redirect admins to their dashboard
  if (user?.role === 'admin') {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return <Outlet />;
};

export default UserRoute;
