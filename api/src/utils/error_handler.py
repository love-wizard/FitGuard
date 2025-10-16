import logging
import sys
from typing import Optional
import traceback
from datetime import datetime

class Logger:
    """Centralized logging configuration"""
    
    def __init__(self, name: str = "fitguard_pro"):
        self.logger = logging.getLogger(name)
        self._setup_logger()

    def _setup_logger(self):
        """Setup logger configuration"""
        # Remove existing handlers
        for handler in self.logger.handlers[:]:
            self.logger.removeHandler(handler)
        
        # Set level
        self.logger.setLevel(logging.INFO)
        
        # Create formatter
        formatter = logging.Formatter(
            '%(asctime)s - %(name)s - %(levelname)s - %(message)s',
            datefmt='%Y-%m-%d %H:%M:%S'
        )
        
        # Console handler
        console_handler = logging.StreamHandler(sys.stdout)
        console_handler.setLevel(logging.INFO)
        console_handler.setFormatter(formatter)
        self.logger.addHandler(console_handler)
        
        # File handler (optional)
        try:
            file_handler = logging.FileHandler('fitguard_pro.log')
            file_handler.setLevel(logging.DEBUG)
            file_handler.setFormatter(formatter)
            self.logger.addHandler(file_handler)
        except Exception:
            pass  # File logging is optional

    def info(self, message: str, extra: Optional[dict] = None):
        """Log info message"""
        self.logger.info(message, extra=extra)

    def warning(self, message: str, extra: Optional[dict] = None):
        """Log warning message"""
        self.logger.warning(message, extra=extra)

    def error(self, message: str, extra: Optional[dict] = None):
        """Log error message"""
        self.logger.error(message, extra=extra)

    def debug(self, message: str, extra: Optional[dict] = None):
        """Log debug message"""
        self.logger.debug(message, extra=extra)

    def critical(self, message: str, extra: Optional[dict] = None):
        """Log critical message"""
        self.logger.critical(message, extra=extra)

    def log_exception(self, message: str, exception: Exception):
        """Log exception with traceback"""
        self.logger.error(f"{message}: {str(exception)}")
        self.logger.error(traceback.format_exc())

# Global logger instance
logger = Logger()

class ErrorHandler:
    """Centralized error handling"""
    
    @staticmethod
    def handle_database_error(error: Exception, operation: str) -> dict:
        """Handle database errors"""
        logger.log_exception(f"Database error during {operation}", error)
        return {
            "success": False,
            "error": {
                "code": "DATABASE_ERROR",
                "message": f"Database operation failed: {operation}",
                "details": str(error) if logger.logger.level == logging.DEBUG else None
            }
        }

    @staticmethod
    def handle_validation_error(error: Exception, field: str) -> dict:
        """Handle validation errors"""
        logger.warning(f"Validation error for field {field}: {str(error)}")
        return {
            "success": False,
            "error": {
                "code": "VALIDATION_ERROR",
                "message": f"Invalid data for field: {field}",
                "details": str(error)
            }
        }

    @staticmethod
    def handle_auth_error(error: Exception, operation: str) -> dict:
        """Handle authentication errors"""
        logger.warning(f"Authentication error during {operation}: {str(error)}")
        return {
            "success": False,
            "error": {
                "code": "AUTH_ERROR",
                "message": f"Authentication failed: {operation}",
                "details": None  # Don't expose auth details
            }
        }

    @staticmethod
    def handle_file_error(error: Exception, operation: str) -> dict:
        """Handle file operation errors"""
        logger.log_exception(f"File error during {operation}", error)
        return {
            "success": False,
            "error": {
                "code": "FILE_ERROR",
                "message": f"File operation failed: {operation}",
                "details": str(error) if logger.logger.level == logging.DEBUG else None
            }
        }

    @staticmethod
    def handle_ai_error(error: Exception, operation: str) -> dict:
        """Handle AI/ML operation errors"""
        logger.log_exception(f"AI error during {operation}", error)
        return {
            "success": False,
            "error": {
                "code": "AI_ERROR",
                "message": f"AI operation failed: {operation}",
                "details": str(error) if logger.logger.level == logging.DEBUG else None
            }
        }

    @staticmethod
    def handle_external_api_error(error: Exception, service: str) -> dict:
        """Handle external API errors"""
        logger.log_exception(f"External API error from {service}", error)
        return {
            "success": False,
            "error": {
                "code": "EXTERNAL_API_ERROR",
                "message": f"External service error: {service}",
                "details": str(error) if logger.logger.level == logging.DEBUG else None
            }
        }

# Global error handler instance
error_handler = ErrorHandler()
