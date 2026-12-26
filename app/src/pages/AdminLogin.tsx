import React, { useState } from 'react'
import { Eye, EyeOff, Users } from 'lucide-react'
import { FaArrowLeft } from 'react-icons/fa'
import { useNavigate, useLocation } from 'react-router-dom'
import { useMenu } from '@/contexts/MenuContext'
import { useDispatch, useSelector } from 'react-redux'
import { AppDispatch, RootState } from '@/lib/store'
import { useToast } from '@/hooks/use-toast'
import { setUser } from '@/lib/features/authSlice'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import Footer from '@/components/screens/Home/Footer'
import { API_BASE_URL } from '@/config/apiConfig'
import { postLoginPath, setSession } from '@/lib/session'
import FlipText from "@/motion/FlipText";
import { Reveal } from "@/components/ui/Reveal";

export function AdminLogin() {
  const { goHome } = useMenu()
  const navigate = useNavigate()
  const location = useLocation()
  const dispatch = useDispatch<AppDispatch>()
  const { loading } = useSelector((state: RootState) => state.auth)
  const { toast } = useToast()
  
  const isClientAdmin = location.pathname.includes('client-admin')
  const [showPassword, setShowPassword] = useState(false)
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false
  })

  const [errors, setErrors] = useState({
    email: '',
    password: ''
  })

  const [isLoading, setIsLoading] = useState(false)

  const validateForm = () => {
    const newErrors = { email: '', password: '' }
    let isValid = true

    if (!formData.email) {
      newErrors.email = 'Email is required'
      isValid = false
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email format is invalid'
      isValid = false
    }

    if (!formData.password) {
      newErrors.password = 'Password is required'
      isValid = false
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters'
      isValid = false
    }

    setErrors(newErrors)
    return isValid
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) return

    setIsLoading(true)

    try {
      const apiEndpoint = isClientAdmin 
        ? `${API_BASE_URL}/api/v1/auth/vendor/login` 
        : `${API_BASE_URL}/api/v1/auth/admin/login`

      const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email.trim(),
          password: formData.password.trim(),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data?.detail || data?.message || 'Invalid email or password')
      }

      // One session at a time: replaces any customer/employee tokens in this browser.
      setSession(isClientAdmin ? 'vendor' : 'admin', data.access_token, data.refresh_token)

      if (!isClientAdmin) {
        // Dispatch user to Redux
        dispatch(setUser({
          user: {
            id: data.user.id,
            name: data.profile.display_name,
            email: data.user.email,
            phone: '',
            user_type: data.user.user_type,
            is_superuser: data.user.is_superuser,
            permissions: data.user.permissions,
          },
          token: data.access_token,
        }))
      }

      toast({
        title: 'Login Successful',
        description: `Welcome back, ${data.profile?.display_name || data.user?.email || 'Admin'}!`,
      })

      setFormData({ email: '', password: '', rememberMe: false })

      // Back to the page that asked for login, else the portal home.
      // Full reload so every slice re-reads the new session.
      window.location.href = postLoginPath(isClientAdmin ? 'vendor' : 'admin', location.search)

    } catch (err: any) {
      toast({
        title: 'Login Failed',
        description: err.message || 'Something went wrong. Please try again.',
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
    // Clear error on type
    setErrors(prev => ({ ...prev, [name]: '' }))
  }


  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <button
            onClick={() => {
              goHome()
              navigate('/')
            }}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-800 font-medium"
          >
            <FaArrowLeft />
            Back to Home
          </button>
        </div>

        <section className="py-8">
          <div className="container mx-auto px-4">
            <div className="text-center mb-1">
              <h1 className="text-4xl md:text-5xl font-bold mb-4">
                <FlipText as="span" onMount className="text-foreground">Welcome</FlipText>{' '}
                <FlipText as="span" onMount className="text-primary" startDelay={0.3}>Back</FlipText>
              </h1>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Login To Your BIGGIFT Account
              </p>
            </div>
          </div>
        </section>

        <section className="py-8">
          <Reveal hero delay={250} className="container mx-auto px-4">
            <div className="flex justify-center">
              <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-border p-5 sm:p-8">
                <div className="space-y-6">
                  <div className="text-center">
                    <div className="flex justify-center mb-4">
                      <div className="w-12 h-12 rounded-full bg-brand-50 flex items-center justify-center">
                        <Users className="w-6 h-6 text-brand-600" />
                      </div>
                    </div>
                    <h2 className="text-xl font-semibold text-foreground">
                      {isClientAdmin ? 'Client Admin Login' : 'Admin Login'}
                    </h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      {isClientAdmin ? 'Access Your Client Admin Account' : 'Access Your Personal BIGGIFT Account'}
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="email">Email Address</Label>
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        placeholder="Enter your email"
                        value={formData.email}
                        onChange={handleInputChange}
                        className={errors.email ? 'border-destructive' : ''}
                      />
                      {errors.email && (
                        <p className="text-sm text-destructive">{errors.email}</p>
                      )}
                    </div>

                 <div className="space-y-2">
  <Label htmlFor="password">Password</Label>
  <div className="relative">
    <Input
      id="password"
      name="password"
      type={showPassword ? 'text' : 'password'}
      placeholder="Enter your password"
      value={formData.password}
      onChange={handleInputChange}
      className={`pr-10 ${errors.password ? 'border-destructive' : ''}`}
    />
    <button
      type="button"
      onClick={() => setShowPassword(prev => !prev)}
      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
    >
      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
    </button>
  </div>
  {errors.password && (
    <p className="text-sm text-destructive">{errors.password}</p>
  )}
</div>

                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="rememberMe"
                          checked={formData.rememberMe}
                          onCheckedChange={(checked) =>
                            setFormData(prev => ({ ...prev, rememberMe: checked as boolean }))
                          }
                        />
                        <Label htmlFor="rememberMe" className="text-sm whitespace-nowrap cursor-pointer select-none">
                          Remember me
                        </Label>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate(isClientAdmin ? '/forgot-password/client-admin' : '/forgot-password/admin')}
                        className="text-sm text-brand-600 hover:text-brand-700 hover:underline whitespace-nowrap"
                      >
                        Forgot password?
                      </button>
                    </div>

                    <Button
                      type="submit"
                      className="w-full bg-brand-600 hover:bg-brand-700 text-white"
                      disabled={isLoading}
                    >
                      {isLoading ? 'Logging In...' : 'Log In →'}
                    </Button>
                  </form>
                </div>
              </div>
            </div>
          </Reveal>
        </section>
      </div>
      <Footer />
    </div>
  )
}