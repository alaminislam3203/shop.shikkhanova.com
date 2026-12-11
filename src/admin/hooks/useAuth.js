import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useGetCurrentUserQuery } from '@/admin/features/auth/authApiSlice';
import { userDetailsFetched } from '@/admin/features/auth/authSlice';

const useAuth = () => {
  const dispatch = useDispatch();
  const { isAuthenticated } = useSelector(state => state.auth);
  const [authChecked, setAuthChecked] = useState(false);

  const { data, isSuccess, isLoading, refetch } = useGetCurrentUserQuery(
    undefined,
    {
      skip: !isAuthenticated,
    },
  );

  useEffect(() => {
    if (!isAuthenticated) {
      setAuthChecked(true);
      document.title = 'Shikkha Nova Shop Admin';
      return;
    }

    if (isLoading && !data) {
      document.title = 'Loading... - Shikkha Nova Shop Admin';
      return;
    }

    setAuthChecked(true);

    if (data) {
      dispatch(userDetailsFetched(data));
      const companyName = data.companyName || data.name || 'Shikkha Nova Shop';
      const companyId = data.companyId || '';

      if (companyId) {
        document.title = `${companyName} (${companyId}) - Shikkha Nova Shop Admin`;
      } else {
        document.title = `${companyName} - Shikkha Nova Shop Admin`;
      }
    } else {
      document.title = 'Shikkha Nova Shop Admin';
    }
  }, [isSuccess, data, dispatch, isAuthenticated, isLoading]);

  return {
    isLoading: isLoading || (isAuthenticated && !authChecked),
    authChecked,
    refetchProfile: refetch,
  };
};

export default useAuth;
