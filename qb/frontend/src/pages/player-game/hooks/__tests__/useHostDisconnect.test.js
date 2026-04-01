import { renderHook, act } from '@testing-library/react';
import useHostDisconnect from '../useHostDisconnect';

describe('useHostDisconnect', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  
  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it('triggers onHostLeft correctly and starts countdown', () => {
    const { result } = renderHook(() => useHostDisconnect());
    
    act(() => {
      result.current.onHostLeft();
    });
    
    expect(result.current.hostDisconnected).toBe(true);
    
    act(() => { jest.advanceTimersByTime(1000); }); 
    act(() => { jest.advanceTimersByTime(1000); }); 
    
    expect(result.current.countdown).toBe(28);
  });

  it('cancels countdown and resets state onHostJoined', () => {
    const { result } = renderHook(() => useHostDisconnect());
    
    act(() => {
      result.current.onHostLeft();
    });
    
    act(() => {
      jest.advanceTimersByTime(5000);
    });
    
    act(() => {
      result.current.onHostJoined();
    });
    
    expect(result.current.hostDisconnected).toBe(false);
  });
});