"""统一 JSON 响应格式"""
from flask import jsonify


def success(data=None, message='ok'):
    """成功响应"""
    return jsonify({
        'code': 200,
        'message': message,
        'data': data
    })


def error(message='error', code=400):
    """错误响应"""
    return jsonify({
        'code': code,
        'message': message,
        'data': None
    }), code


def not_found(message='资源不存在'):
    """404 响应"""
    return error(message, 404)
