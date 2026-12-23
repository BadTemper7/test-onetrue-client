import { getSelectedYard } from "../lib/yardSelection";
import { create } from "zustand";
import { api, getApiError } from "../lib/api";

let fetchGeneration = 0;

export const useBookingStore = create((set, get) => ({
  bookings: [],
  summary: null,
  recordLimit: 300,
  loading: false,
  submitting: false,
  error: "",

  fetchBookings: async ({ silent = false } = {}) => {
    const generation = ++fetchGeneration;
    if (!silent) set({ loading: true, error: "" });
    try {
      const yardId = getSelectedYard();
      const { data } = await api.get("/client/bookings", { params: yardId ? { yardId } : {} });
      if (generation === fetchGeneration) set({ bookings: data.bookings || [], summary: data.summary || null, recordLimit: data.limit || 300, loading: false, error: "" });
      return data.bookings || [];
    } catch (error) {
      if (generation === fetchGeneration) set(silent ? { loading: false } : { loading: false, error: getApiError(error) });
      throw error;
    }
  },

  createBooking: async (payload) => {
    set({ submitting: true, error: "" });
    try {
      const isMultipart = typeof FormData !== "undefined" && payload instanceof FormData;
      const { data } = await api.post(
        "/client/bookings",
        payload,
        isMultipart ? { headers: { "Content-Type": "multipart/form-data" } } : undefined,
      );
      ++fetchGeneration;
      set({
        bookings: getSelectedYard() && data.booking.yardId !== getSelectedYard() ? get().bookings : [data.booking, ...get().bookings.filter((item) => item.id !== data.booking.id)],
        loading: false,
        submitting: false,
      });
      return data;
    } catch (error) {
      set({ submitting: false, error: getApiError(error) });
      throw error;
    }
  },

  requestGateOut: async (bookingId, payload) => {
    set({ submitting: true, error: "" });
    try {
      const { data } = await api.post(
        `/client/bookings/${bookingId}/gate-out-request`,
        payload,
      );
      ++fetchGeneration;
      set({
        loading: false,
        bookings: get().bookings.map((item) =>
          item.id === bookingId ? data.booking : item,
        ),
        submitting: false,
      });
      return data;
    } catch (error) {
      set({ submitting: false, error: getApiError(error) });
      throw error;
    }
  },

  requestGateOutReversal: async (bookingId, payload) => {
    set({ submitting: true, error: "" });
    try {
      const { data } = await api.post(
        `/client/bookings/${bookingId}/gate-out-reversal-request`,
        payload,
      );
      ++fetchGeneration;
      set({
        loading: false,
        bookings: get().bookings.map((item) =>
          item.id === bookingId ? data.booking : item,
        ),
        submitting: false,
      });
      return data;
    } catch (error) {
      set({ submitting: false, error: getApiError(error) });
      throw error;
    }
  },

  submitPayment: async (bookingId, payload) => {
    set({ submitting: true, error: "" });
    try {
      const formData = new FormData();
      if (payload.paymentTypeId) formData.append("paymentTypeId", payload.paymentTypeId);
      if (payload.paymentReferenceNumber) formData.append("paymentReferenceNumber", payload.paymentReferenceNumber);
      if (payload.paymentRemarks) formData.append("paymentRemarks", payload.paymentRemarks);
      formData.append("isVatApplicable", String(payload.isVatApplicable !== false));
      if (payload.paymentProof) formData.append("paymentProof", payload.paymentProof);

      const { data } = await api.post(
        `/client/bookings/${bookingId}/payment`,
        formData,
      );
      ++fetchGeneration;
      set({
        loading: false,
        bookings: get().bookings.map((item) =>
          item.id === bookingId ? data.booking : item,
        ),
        submitting: false,
      });
      return data;
    } catch (error) {
      set({ submitting: false, error: getApiError(error) });
      throw error;
    }
  },

  clearError: () => set({ error: "" }),
}));
