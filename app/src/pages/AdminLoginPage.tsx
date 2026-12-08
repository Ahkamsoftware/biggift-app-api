import React, { useState } from 'react'
import { Shield, Users } from 'lucide-react'
import { FaArrowLeft } from 'react-icons/fa'
import { useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { AppDispatch, RootState } from '@/lib/store'
import { useToast } from '@/hooks/use-toast'
import { clearError, setUser } from '@/lib/features/authSlice'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import Footer from '@/components/screens/Home/Footer'
import { loginUser } from '@/lib/features/authenticationSlice'

export function AdminLoginPage() {
  const navigate = useNavigate()
  const dispatch = useDispatch<AppDispatch>()
  const { loading, error } = useSelector((state: RootState) => state.authentication)
  const { toast } = useToast()
  
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false
  })
  
  const [errors, setErrors] = useState({
    email: '',
    password: ''
  })

  const validateForm = () => {
    const newErrors = { email: '', password: '' }
    let isValid = true

    // Email validation
    if (!formData.email) {
      newErrors.email = 'Email is required'
      isValid = false
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email format is invalid'
      isValid = false
    }

    // Password validation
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

    try {
      const resultAction = await dispatch(
        loginUser({
          email_address: formData.email,
          password: formData.password
        })
      )

      if (loginUser.fulfilled.match(resultAction)) {
        toast({
          title: 'Login Successful',
          description: `Welcome back, ${resultAction.payload.user.first_name}!`
        })
        setFormData({ email: '', password: '', rememberMe: false })
        navigate('/admin/dashboard')
      } else {
        toast({
          title: 'Login Failed',
          description: (resultAction.payload as string) || 'Unknown error',
          variant: 'destructive'
        })
      }
    } catch {
      toast({
        title: 'Login Failed',
        description: 'Server error',
        variant: 'destructive'
      })
    }
  }
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))

    if (errors[name as keyof typeof errors]) {
      setErrors(prev => ({ ...prev, [name]: '' }))
    }
    if (error) {
      dispatch(clearError())
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <button
          onClick={() => navigate("/")}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-800 font-medium"
        >
          <FaArrowLeft />
          Back to Home
        </button>
        <section className="py-8">
          <div className="container mx-auto px-4">
            <div className="text-center mb-1">
              <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
                Admin Login
              </h1>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Login To Your Admin Dashboard
              </p>
            </div>
          </div>
        </section>
        <section className="py-8">
          <div className="container mx-auto px-4">
            <div className="flex justify-center">
              <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-border p-5 sm:p-8">
                <div className="space-y-6">
                  <div className="text-center">
                    <div className="flex justify-center mb-4">
                      <div className="w-12 h-12 rounded-full bg-brand-50 flex items-center justify-center">
                        <Shield className="w-6 h-6 text-brand-600" />
                      </div>
                    </div>
                    <h2 className="text-xl font-semibold text-foreground">Admin Login</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Access Your BIGGIFT Admin Account
                    </p>
                  </div>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="email">Email Address</Label>
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        placeholder="Enter your admin email"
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
                      <Input
                        id="password"
                        name="password"
                        type="password"
                        placeholder="Enter your password"
                        value={formData.password}
                        onChange={handleInputChange}
                        className={errors.password ? 'border-destructive' : ''}
                      />
                      {errors.password && (
                        <p className="text-sm text-destructive">{errors.password}</p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="rememberMe"
                          checked={formData.rememberMe}
                          onCheckedChange={checked =>
                            setFormData(prev => ({ ...prev, rememberMe: checked as boolean }))
                          }
                        />
                        <Label htmlFor="rememberMe" className="text-sm whitespace-nowrap cursor-pointer select-none">
                          Remember me
                        </Label>
                      </div>
                      <button
                        type="button"
                        className="text-sm text-brand-600 hover:text-brand-700 hover:underline whitespace-nowrap"
                      >
                        Forgot password?
                      </button>
                    </div>
                    {error && (
                      <div className="bg-destructive/10 border border-destructive/30 rounded-md p-3">
                        <p className="text-sm text-destructive">{error}</p>
                      </div>
                    )}
                    <Button
                      type="submit"
                      className="w-full bg-brand-600 hover:bg-brand-700 text-white"
                      disabled={loading}
                    >
                      {loading ? 'Logging In...' : 'Log In →'}
                    </Button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
      <Footer />
    </div>
  )
}

export default AdminLoginPage
