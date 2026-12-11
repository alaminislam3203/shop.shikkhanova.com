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
      document.title = 'Merxo-Hub Console';
      return;
    }

    if (isLoading && !data) {
      document.title = 'Loading... - Merxo-Hub Console';
      return;
    }

    setAuthChecked(true);

    if (data) {
      dispatch(userDetailsFetched(data));
      const companyName = data.companyName || data.name || 'Merxo-Hub';
      const companyId = data.companyId || '';

      if (companyId) {
        document.title = `${companyName} (${companyId}) - Merxo-Hub Console`;
      } else {
        document.title = `${companyName} - Merxo-Hub Console`;
      }
    } else {
      document.title = 'Merxo-Hub Console';
    }
  }, [isSuccess, data, dispatch, isAuthenticated, isLoading]);

  return {
    isLoading: isLoading || (isAuthenticated && !authChecked),
    authChecked,
    refetchProfile: refetch,
  };
};

export default useAuth;
