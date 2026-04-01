import React from 'react'
import './ErrorBoundary.css'

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null, errorInfo: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true }
  }

  componentDidCatch(error, errorInfo) {
    this.setState({
      error: error,
      errorInfo: errorInfo
    })

    // 记录错误到控制台
    console.error('ErrorBoundary caught an error:', error, errorInfo)

    // 如果配置了错误上报服务，可以在这里发送错误
    // errorReporter.captureException(error, { extra: errorInfo })
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null, errorInfo: null })
  }

  render() {
    if (this.state.hasError) {
      // 自定义错误UI
      return (
        <div className="error-boundary">
          <div className="error-boundary__content">
            <div className="error-boundary__icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
            </div>
            <h2 className="error-boundary__title">出了点问题</h2>
            <p className="error-boundary__message">应用遇到了意外错误，请尝试刷新页面。</p>
            {this.state.error && (
              <details className="error-boundary__details">
                <summary>错误详情</summary>
                <pre className="error-boundary__stack">
                  {this.state.error.toString()}
                  {this.state.errorInfo && this.state.errorInfo.componentStack}
                </pre>
              </details>
            )}
            <div className="error-boundary__actions">
              <button className="btn btn-primary" onClick={this.handleRetry}>
                重试
              </button>
              <button className="btn btn-secondary" onClick={() => window.location.reload()}>
                刷新页面
              </button>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

// 函数式错误边界 Hook（用于函数组件）
export function withErrorBoundary(WrappedComponent, ErrorFallback = null) {
  return function ErrorBoundaryWrapper(props) {
    return (
      <ErrorBoundary FallbackComponent={ErrorFallback}>
        <WrappedComponent {...props} />
      </ErrorBoundary>
    )
  }
}

// 简单的错误Hook（用于捕获事件处理器错误）
export function useErrorHandler() {
  const [error, setError] = React.useState(null)

  const resetError = React.useCallback(() => {
    setError(null)
  }, [])

  React.useEffect(() => {
    if (error) {
      throw error
    }
  }, [error])

  return { setError, resetError }
}

export default ErrorBoundary
