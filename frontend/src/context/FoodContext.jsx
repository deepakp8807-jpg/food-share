import { createContext, useCallback, useContext, useState } from 'react';
import foodService from '../api/foodService';
import { getApiErrorMessage } from '../api/axiosClient';
import { normalizeFood } from '../utils/formatters';

const FoodContext = createContext(null);

export function FoodProvider({ children }) {
  const [foods, setFoods] = useState([]);
  const [foodsLoading, setFoodsLoading] = useState(false);
  const [foodsError, setFoodsError] = useState('');

  const fetchFoods = useCallback(async (params = {}) => {
    setFoodsLoading(true);
    setFoodsError('');
    try {
      const data = await foodService.getFoods(params);
      const normalized = (data?.foods || []).map(normalizeFood);
      setFoods(normalized);
      return normalized;
    } catch (error) {
      const msg = getApiErrorMessage(error, 'Failed to load food listings.');
      setFoodsError(msg);
      return [];
    } finally {
      setFoodsLoading(false);
    }
  }, []);

  const createFoodListing = useCallback(async (formData) => {
    const data = await foodService.createFood(formData);
    const created = normalizeFood(data.food);
    setFoods((prev) => [created, ...prev]);
    return created;
  }, []);

  const updateFoodListing = useCallback(async (id, payload) => {
    const data = await foodService.updateFood(id, payload);
    const updated = normalizeFood(data.food);
    setFoods((prev) => prev.map((item) => (item.id === id ? updated : item)));
    return updated;
  }, []);

  const deleteFoodListing = useCallback(async (id) => {
    await foodService.deleteFood(id);
    setFoods((prev) => prev.filter((item) => item.id !== id));
  }, []);

  return (
    <FoodContext.Provider
      value={{
        foods,
        foodsLoading,
        foodsError,
        fetchFoods,
        createFoodListing,
        updateFoodListing,
        deleteFoodListing,
      }}
    >
      {children}
    </FoodContext.Provider>
  );
}

export function useFood() {
  const ctx = useContext(FoodContext);
  if (!ctx) {
    throw new Error('useFood must be used inside a FoodProvider');
  }
  return ctx;
}
