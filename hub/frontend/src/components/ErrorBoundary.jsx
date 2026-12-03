import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected UI error.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="panel error-banner" style={{ margin: '2rem' }}>
          <h3>View failed to render</h3>
          <p>{this.state.message}</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => this.setState({ hasError: false, message: '' })}
          >
            Retry View
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
