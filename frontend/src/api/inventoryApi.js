import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

import { logout, setCredentials } from "@/store/authSlice";

const baseUrl =
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000/api/v1";

const rawBaseQuery = fetchBaseQuery({
  baseUrl,
  credentials: "include",
  prepareHeaders: (headers, { getState }) => {
    const token = getState().auth?.accessToken;

    if (token) {
      headers.set("authorization", `Bearer ${token}`);
    }

    return headers;
  },
});

async function baseQueryWithReauth(args, api, extraOptions) {
  let result = await rawBaseQuery(args, api, extraOptions);
  const hasAccessToken = Boolean(api.getState().auth?.accessToken);
  const isAuthRequest =
    typeof args === "object" &&
    args?.url &&
    ["/auth/login", "/auth/signup", "/auth/refresh", "/auth/logout"].includes(
      args.url
    );

  if (result.error?.status === 401 && hasAccessToken && !isAuthRequest) {
    const refreshResult = await rawBaseQuery(
      { url: "/auth/refresh", method: "POST" },
      api,
      extraOptions
    );

    if (refreshResult.data?.access_token) {
      api.dispatch(setCredentials(refreshResult.data));
      result = await rawBaseQuery(args, api, extraOptions);
    } else {
      api.dispatch(logout());
    }
  }

  return result;
}

export const inventoryApi = createApi({
  reducerPath: "inventoryApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Products", "Customers", "Orders", "Dashboard", "AuthUser"],
  endpoints: (builder) => ({
    signup: builder.mutation({
      query: (body) => ({
        url: "/auth/signup",
        method: "POST",
        body,
      }),
      invalidatesTags: ["AuthUser"],
    }),
    login: builder.mutation({
      query: (body) => ({
        url: "/auth/login",
        method: "POST",
        body,
      }),
      invalidatesTags: ["AuthUser"],
    }),
    getMe: builder.query({
      query: () => "/auth/me",
      providesTags: ["AuthUser"],
    }),
    refreshSession: builder.mutation({
      query: () => ({
        url: "/auth/refresh",
        method: "POST",
      }),
      invalidatesTags: ["AuthUser"],
    }),
    logoutSession: builder.mutation({
      query: () => ({
        url: "/auth/logout",
        method: "POST",
      }),
      invalidatesTags: ["AuthUser"],
    }),
    requestPasswordReset: builder.mutation({
      query: (body) => ({
        url: "/auth/password-reset/request",
        method: "POST",
        body,
      }),
    }),
    confirmPasswordReset: builder.mutation({
      query: (body) => ({
        url: "/auth/password-reset/confirm",
        method: "POST",
        body,
      }),
    }),

    getProducts: builder.query({
      query: () => "/products",
      providesTags: (result = []) => [
        { type: "Products", id: "LIST" },
        ...result.map((product) => ({ type: "Products", id: product.id })),
      ],
    }),
    getProduct: builder.query({
      query: (id) => `/products/${id}`,
      providesTags: (_result, _error, id) => [{ type: "Products", id }],
    }),
    createProduct: builder.mutation({
      query: (body) => ({
        url: "/products",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "Products", id: "LIST" },
        "Dashboard",
      ],
    }),
    updateProduct: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/products/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Products", id },
        { type: "Products", id: "LIST" },
        "Dashboard",
      ],
    }),
    deleteProduct: builder.mutation({
      query: (id) => ({
        url: `/products/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [
        { type: "Products", id: "LIST" },
        "Dashboard",
      ],
    }),

    getCustomers: builder.query({
      query: () => "/customers",
      providesTags: (result = []) => [
        { type: "Customers", id: "LIST" },
        ...result.map((customer) => ({ type: "Customers", id: customer.id })),
      ],
    }),
    getCustomer: builder.query({
      query: (id) => `/customers/${id}`,
      providesTags: (_result, _error, id) => [{ type: "Customers", id }],
    }),
    createCustomer: builder.mutation({
      query: (body) => ({
        url: "/customers",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "Customers", id: "LIST" },
        "Dashboard",
      ],
    }),
    deleteCustomer: builder.mutation({
      query: (id) => ({
        url: `/customers/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [
        { type: "Customers", id: "LIST" },
        "Dashboard",
      ],
    }),

    getOrders: builder.query({
      query: () => "/orders",
      providesTags: (result = []) => [
        { type: "Orders", id: "LIST" },
        ...result.map((order) => ({ type: "Orders", id: order.id })),
      ],
    }),
    getOrder: builder.query({
      query: (id) => `/orders/${id}`,
      providesTags: (_result, _error, id) => [{ type: "Orders", id }],
    }),
    createOrder: builder.mutation({
      query: (body) => ({
        url: "/orders",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "Orders", id: "LIST" },
        { type: "Products", id: "LIST" },
        "Dashboard",
      ],
    }),
    cancelOrder: builder.mutation({
      query: (id) => ({
        url: `/orders/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "Orders", id },
        { type: "Orders", id: "LIST" },
        { type: "Products", id: "LIST" },
        "Dashboard",
      ],
    }),

    getDashboardSummary: builder.query({
      query: () => "/dashboard/summary",
      providesTags: ["Dashboard"],
    }),
  }),
});

export const {
  useSignupMutation,
  useLoginMutation,
  useGetMeQuery,
  useRefreshSessionMutation,
  useLogoutSessionMutation,
  useRequestPasswordResetMutation,
  useConfirmPasswordResetMutation,
  useGetProductsQuery,
  useGetProductQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
  useGetCustomersQuery,
  useGetCustomerQuery,
  useCreateCustomerMutation,
  useDeleteCustomerMutation,
  useGetOrdersQuery,
  useGetOrderQuery,
  useCreateOrderMutation,
  useCancelOrderMutation,
  useGetDashboardSummaryQuery,
} = inventoryApi;
