import { createContext, useContext } from 'react';

type NavigationContextType = {
  onNavigate: (page: string) => void;
};

export const NavigationContext = createContext<NavigationContextType>({
  onNavigate: () => console.warn('onNavigate called outside of a NavigationProvider'),
});

export const useNavigation = () => useContext(NavigationContext);