import { Navigate, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectIsLoggedIn, selectUser } from '../store/authSlice';

const DietitianRoute = () => {
  const isLoggedIn = useSelector(selectIsLoggedIn);
  const user = useSelector(selectUser);

  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }

  if (user?.role !== 'dietitian') {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
};

export default DietitianRoute;
