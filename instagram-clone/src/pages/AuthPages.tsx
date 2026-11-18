import { useEffect, useRef, useState } from "react";
import { Link, Navigate, Outlet, useLocation, useNavigate, useParams } from "react-router-dom";
import { useForm, type UseFormRegisterReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Facebook } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  clearAuthError,
  forgotPassword,
  loginUser,
  registerUser,
  resetPassword,
} from "@/store/authSlice";
import {
  resendVerificationEmailApi,
  verifyEmailApi,
} from "@/services/api";
import { FullScreenLoader } from "@/components/ui";

const loginSchema = z.object({
  email: z.string().min(1, "Vui lòng nhập email").email("Email không hợp lệ"),
  password: z.string().min(8, "Mật khẩu phải tối thiểu là 8 ký tự"),
});

const registerSchema = z
  .object({
    email: z.string().email("Email không hợp lệ"),
    username: z.string().min(1, "Vui lòng nhập username"),
    fullName: z.string().min(1, "Vui lòng nhập họ và tên"),
    password: z
      .string()
      .min(8, "Mật khẩu tối thiểu 8 ký tự")
      .regex(/[A-Z]/, "Mật khẩu phải có ít nhất 1 chữ in hoa")
      .regex(/[a-z]/, "Mật khẩu phải có ít nhất 1 chữ in thường"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Mật khẩu xác nhận không khớp",
    path: ["confirmPassword"],
  });

const forgotSchema = z.object({
  email: z.string().email("Email không hợp lệ"),
});

const resetSchema = z
  .object({
    password: z
      .string()
      .min(8, "Mật khẩu tối thiểu 8 ký tự")
      .regex(/[A-Z]/, "Mật khẩu phải có ít nhất 1 chữ in hoa")
      .regex(/[a-z]/, "Mật khẩu phải có ít nhất 1 chữ in thường"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Mật khẩu xác nhận không khớp",
    path: ["confirmPassword"],
  });

export function FloatingInput({
  label,
  type = "text",
  error,
  registration,
}: {
  label: string;
  type?: string;
  error?: string;
  registration: UseFormRegisterReturn;
}) {
  return (
    <div className="relative">
      <input
        type={type}
        placeholder=" "
        {...registration}
        className={`peer w-full bg-[#25292e] border ${
          error ? "border-red-500" : "border-[#262626]"
        } rounded px-3 pt-4 pb-2 text-sm text-white focus:outline-none`}
      />
      <label className="pointer-events-none absolute left-3 top-3 text-sm text-gray-400 transition-all duration-150 peer-focus:top-0 peer-focus:text-xs peer-not-placeholder-shown:top-0 peer-not-placeholder-shown:text-xs">
        {label}
      </label>
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );
}

function LoginForm() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { error, isAuthenticated, loginLoading } = useAppSelector(
    (s) => s.auth
  );
  const {
    register,
    handleSubmit,
    formState: { errors },
    clearErrors,
    watch,
  } = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
  });

  useEffect(() => {
    const sub = watch(() => {
      clearErrors();
    });
    return () => sub.unsubscribe();
  }, [watch, clearErrors]);

  const from = (location.state as { from?: string })?.from ?? "/";

  useEffect(() => {
    if (isAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, from, navigate]);

  const onSubmit = (data: z.infer<typeof loginSchema>) => {
    dispatch(loginUser(data));
  };

  const clearErr = () => {
    dispatch(clearAuthError());
  };

  return (
    <div className="w-full max-w-sm space-y-6">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
        <FloatingInput
          label="Email"
          registration={register("email", { onChange: clearErr })}
          error={errors.email?.message}
        />
        <FloatingInput
          label="Mật khẩu"
          type="password"
          registration={register("password", { onChange: clearErr })}
          error={errors.password?.message}
        />
        {error && <p className="text-red-500 text-xs">{error}</p>}
        <button
          type="submit"
          disabled={loginLoading}
          className="mt-2 w-full bg-[#3846b5] hover:bg-[#3846b5]/90 text-white py-2 rounded-lg font-semibold transition disabled:opacity-60 cursor-pointer"
        >
          {loginLoading ? "Đang đăng nhập..." : "Đăng nhập"}
        </button>
      </form>

      <div className="flex items-center gap-4">
        <div className="h-px flex-1 bg-[#262626]" />
        <span className="text-xs text-gray-400 font-semibold">HOẶC</span>
        <div className="h-px flex-1 bg-[#262626]" />
      </div>

      <button
        type="button"
        className="flex items-center justify-center gap-2 w-full text-[#1877f2] text-sm font-semibold cursor-pointer"
      >
        <span className="relative bg-[#0095f6] rounded-full w-5 h-5">
          <Facebook
            size={20}
            fill="#0c1014"
            strokeWidth={0}
            className="absolute left-1/2 -bottom-0.5 -translate-x-1/2"
          />
        </span>
        Đăng nhập bằng Facebook
      </button>

      <div className="text-center">
        <Link
          to="/forgot-password"
          className="text-sm text-[#fafafa] font-semibold hover:underline"
        >
          Quên mật khẩu?
        </Link>
      </div>
    </div>
  );
}

function RegisterForm() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { error, registerLoading } = useAppSelector((s) => s.auth);
  const {
    register,
    handleSubmit,
    formState: { errors },
    clearErrors,
    watch,
  } = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
  });

  useEffect(() => {
    const sub = watch(() => {
      clearErrors();
      dispatch(clearAuthError());
    });
    return () => sub.unsubscribe();
  }, [watch, clearErrors, dispatch]);

  return (
    <div className="w-full max-w-sm space-y-6">
      <form
        onSubmit={handleSubmit((data) => {
          dispatch(registerUser(data)).then((res) => {
            if (registerUser.fulfilled.match(res)) {
              navigate("/verify-email", { state: { email: data.email } });
            }
          });
        })}
        className="space-y-3"
      >
        <FloatingInput
          label="Email"
          registration={register("email")}
          error={errors.email?.message}
        />
        <FloatingInput
          label="Username"
          registration={register("username")}
          error={errors.username?.message}
        />
        <FloatingInput
          label="Họ và tên"
          registration={register("fullName")}
          error={errors.fullName?.message}
        />
        <FloatingInput
          label="Mật khẩu"
          type="password"
          registration={register("password")}
          error={errors.password?.message}
        />
        <FloatingInput
          label="Xác nhận mật khẩu"
          type="password"
          registration={register("confirmPassword")}
          error={errors.confirmPassword?.message}
        />
        {error && <p className="text-red-500 text-xs">{error}</p>}
        <button
          type="submit"
          disabled={registerLoading}
          className="mt-2 w-full bg-[#3846b5] hover:bg-[#3846b5]/90 text-white py-2 rounded-lg font-semibold transition disabled:opacity-60 cursor-pointer"
        >
          {registerLoading ? "Đang đăng ký..." : "Đăng ký"}
        </button>
      </form>
    </div>
  );
}

export function LoginPage() {
  const [mode, setMode] = useState<"login" | "register">("login");

  return (
    <div className="min-h-screen bg-linear-to-br from-[#0b0f14] to-black text-white flex flex-col">
      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-6xl grid grid-cols-1 md:grid-cols-2 gap-12 px-6">
          <div className="hidden md:flex items-center justify-center">
            <img
              src="/images/login.png"
              alt=""
              className="max-w-130 drop-shadow-2xl"
            />
          </div>
          <div className="flex items-center justify-center">
            <div className="w-full max-w-sm space-y-6">
              <div className="bg-transparent px-10 pb-6 space-y-6">
                <img
                  src="/icons/logo.svg"
                  alt="Instagram"
                  className="w-45 mx-auto mb-10"
                />
                {mode === "login" ? <LoginForm /> : <RegisterForm />}
              </div>
              <div className="text-center text-sm">
                {mode === "login" ? (
                  <>
                    Bạn chưa có tài khoản?{" "}
                    <button
                      className="text-blue-500 font-semibold cursor-pointer"
                      onClick={() => setMode("register")}
                    >
                      Đăng ký
                    </button>
                  </>
                ) : (
                  <>
                    Bạn đã có tài khoản?{" "}
                    <button
                      className="text-blue-500 font-semibold cursor-pointer"
                      onClick={() => setMode("login")}
                    >
                      Đăng nhập
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <footer className="text-xs text-gray-400 text-center py-10 space-y-2">
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-2">
          <span>Meta</span>
          <span>Giới thiệu</span>
          <span>Instagram Lite</span>
          <span>Vị trí</span>
          <span>Blog</span>
          <span>Việc làm</span>
          <span>Trợ giúp</span>
          <span>API</span>
          <span>Quyền riêng tư</span>
          <span>Điều khoản</span>
        </div>
        <p>© 2026 Instagram from F8</p>
      </footer>
    </div>
  );
}

export function ProtectedRoute() {
  const { isAuthenticated, isInitialized } = useAppSelector((s) => s.auth);
  const location = useLocation();
  if (!isInitialized) return <FullScreenLoader />;
  return isAuthenticated ? (
    <Outlet />
  ) : (
    <Navigate to="/login" replace state={{ from: location.pathname }} />
  );
}

export function VerifyEmailNoticePage() {
  const email = (useLocation().state as { email?: string })?.email;
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0c1014]">
      <div className="w-full max-w-md bg-[#25292e] text-[#f5f5f5] rounded-lg px-20 py-10 text-center space-y-4">
        <img
          src="/icons/logo.svg"
          alt="Instagram"
          className="w-36 mx-auto mb-4"
        />
        <h1 className="text-lg font-semibold">Xác thực email</h1>
        <p className="text-sm text-white leading-relaxed">
          Chúng tôi đã gửi link xác thực đến email của bạn. Vui lòng kiểm tra hộp
          thư để kích hoạt tài khoản.
        </p>
        {email && (
          <button
            onClick={async () => {
              if (!email) return;
              try {
                setLoading(true);
                await resendVerificationEmailApi({ email });
                setMessage(
                  "Email xác thực đã được gửi lại. Vui lòng kiểm tra hộp thư."
                );
              } catch (e: unknown) {
                setMessage(
                  (e as { message?: string })?.message || "Có lỗi xảy ra"
                );
              } finally {
                setLoading(false);
              }
            }}
            disabled={loading}
            className="mt-4 w-full bg-[#0095f6] hover:bg-[#1877f2] py-2 rounded-lg font-semibold transition disabled:opacity-60 cursor-pointer"
          >
            {loading ? "Đang gửi..." : "Gửi lại email xác thực"}
          </button>
        )}
        {message && <p className="text-sm text-green-600 mt-2">{message}</p>}
      </div>
    </div>
  );
}

export function VerifyEmailTokenPage() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const calledRef = useRef(false);
  const [status, setStatus] = useState<"loading" | "success" | "error">(
    "loading"
  );
  const [message, setMessage] = useState("Đang xác thực email...");

  useEffect(() => {
    if (!token || calledRef.current) return;
    calledRef.current = true;
    (async () => {
      try {
        await verifyEmailApi(token);
        setStatus("success");
        setMessage(
          "Email đã được xác thực thành công. Đang chuyển tới đăng nhập..."
        );
        setTimeout(() => {
          navigate("/login", {
            replace: true,
            state: {
              message: "Xác thực email thành công. Vui lòng đăng nhập.",
            },
          });
        }, 1500);
      } catch (e) {
        setStatus("error");
        setMessage(
          e instanceof Error
            ? e.message
            : "Link xác thực không hợp lệ hoặc đã hết hạn"
        );
        setTimeout(() => {
          navigate("/verify-email", { replace: true });
        }, 2000);
      }
    })();
  }, [token, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0c1014]">
      <div className="w-full max-w-md bg-[#25292e] text-[#f5f5f5] rounded-lg px-20 py-10 text-center space-y-4">
        <img
          src="/icons/logo.svg"
          alt="Instagram"
          className="w-36 mx-auto mb-2"
        />
        <p
          className={`text-sm font-medium ${
            status === "error"
              ? "text-red-500"
              : status === "success"
              ? "text-green-600"
              : "text-zinc-300"
          }`}
        >
          {message}
        </p>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const dispatch = useAppDispatch();
  const { forgotLoading, forgotSuccess, error } = useAppSelector((s) => s.auth);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof forgotSchema>>({
    resolver: zodResolver(forgotSchema),
  });

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0c1014]">
      <div className="w-full max-w-md bg-black text-[#f5f5f5] rounded-lg px-20 py-10 space-y-4">
        <h1 className="text-xl font-bold text-center">Quên mật khẩu</h1>
        {forgotSuccess ? (
          <p className="text-green-500 text-sm text-center">
            Email đặt lại mật khẩu đã được gửi. Vui lòng kiểm tra hộp thư 📧
          </p>
        ) : (
          <form
            onSubmit={handleSubmit((data) => {
              dispatch(forgotPassword(data.email));
            })}
            className="space-y-3"
          >
            <FloatingInput
              label="Email"
              registration={register("email", {
                onChange: () => dispatch(clearAuthError()),
              })}
              error={errors.email?.message}
            />
            {error && <p className="text-red-500 text-xs">{error}</p>}
            <button
              type="submit"
              disabled={forgotLoading}
              className="w-full bg-[#3846b5] text-white py-2 rounded-lg font-semibold disabled:opacity-60"
            >
              {forgotLoading ? "Đang gửi..." : "Gửi email reset"}
            </button>
          </form>
        )}
        <div className="text-center">
          <Link to="/login" className="text-sm text-blue-400 hover:underline">
            Quay lại đăng nhập
          </Link>
        </div>
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { token } = useParams<{ token: string }>();
  const { resetLoading, resetSuccess, error } = useAppSelector((s) => s.auth);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof resetSchema>>({
    resolver: zodResolver(resetSchema),
  });

  useEffect(() => {
    if (resetSuccess) {
      setTimeout(() => {
        navigate("/login");
      }, 1500);
    }
  }, [resetSuccess, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0c1014]">
      <div className="w-full max-w-md bg-black text-[#f5f5f5] rounded-lg px-20 py-10 space-y-4">
        <h1 className="text-xl font-bold text-center">Đặt mật khẩu mới</h1>
        {resetSuccess ? (
          <p className="text-green-500 text-sm text-center">
            Đặt lại mật khẩu thành công 🎉 Đang chuyển về trang đăng nhập...
          </p>
        ) : (
          <form
            onSubmit={handleSubmit((data) => {
              if (token) {
                dispatch(
                  resetPassword({
                    token,
                    password: data.password,
                    confirmPassword: data.confirmPassword,
                  })
                );
              }
            })}
            className="space-y-3"
          >
            <FloatingInput
              label="Mật khẩu mới"
              type="password"
              registration={register("password", {
                onChange: () => dispatch(clearAuthError()),
              })}
              error={errors.password?.message}
            />
            <FloatingInput
              label="Xác nhận mật khẩu"
              type="password"
              registration={register("confirmPassword")}
              error={errors.confirmPassword?.message}
            />
            {error && <p className="text-red-500 text-xs">{error}</p>}
            <button
              type="submit"
              disabled={resetLoading}
              className="w-full bg-[#3846b5] text-white py-2 rounded-lg font-semibold disabled:opacity-60"
            >
              {resetLoading ? "Đang xử lý..." : "Đặt lại mật khẩu"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
