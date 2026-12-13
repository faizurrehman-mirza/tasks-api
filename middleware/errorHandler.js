function notFound(req, res){
    res.status(404).json({error : `cannot get ${req.method} ${req.path}`});
}


function errorHandler(err, req, res, next) {
    if(res.headersSent) return next(err);

    if(err.type === 'entity.parse.failed'){
        return res.status(400).json({error : 'invalid JSON in request body'})
    }

    console.log(err);

    return res.status(500).json({error : 'internal sever error'})
}

module.exports = { errorHandler,notFound }